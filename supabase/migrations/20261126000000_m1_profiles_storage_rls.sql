-- ==============================================================================
-- M1 MIGRATION: PROFILES TRIGGER, COMPLETE RLS POLICIES & PRIVATE ASSET STORAGE
-- Source of truth: Master PRD & Engineering Specification v1.0 (M1)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Profile RLS completeness & automatic auth.users -> profiles trigger
-- ------------------------------------------------------------------------------
CREATE POLICY "Users can insert their own profile"
    ON profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
    ON profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can delete their own profile"
    ON profiles FOR DELETE
    TO authenticated
    USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    raw_name TEXT;
    safe_name TEXT;
    default_avatar JSONB;
BEGIN
    raw_name := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'display_name'), ''),
        NULLIF(TRIM(SPLIT_PART(NEW.email, '@', 1)), ''),
        'Curator'
    );
    safe_name := LEFT(raw_name, 30);
    IF char_length(safe_name) < 2 THEN
        safe_name := 'Curator';
    END IF;

    default_avatar := '{
        "preset": "avatar-classic-curator",
        "hairStyle": "parted-classic",
        "hairColor": "#2C2219",
        "clothingPreset": "tweed-jacket",
        "clothingColor": "#46372A",
        "skinTone": "#F4D0B4",
        "accessories": []
    }'::jsonb;

    INSERT INTO public.profiles (id, display_name, avatar_config)
    VALUES (NEW.id, safe_name, default_avatar)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 2. Additional Table RLS Policies (Reports, Visitors, Published Snapshots)
-- ------------------------------------------------------------------------------
CREATE POLICY "Users can submit moderation reports"
    ON reports_and_moderation FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view their own submitted reports"
    ON reports_and_moderation FOR SELECT
    TO authenticated
    USING (auth.uid() = reporter_id);

CREATE POLICY "Users can view their visit history"
    ON experience_visitors FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can read public platform limits"
    ON platform_settings FOR SELECT
    TO authenticated
    USING (
        setting_key IN ('max_upload_size_bytes', 'global_max_visitors_per_experience')
    );

CREATE POLICY "Visitors can read active published versions"
    ON experience_versions FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM experiences
            WHERE experiences.current_version_id = experience_versions.id
            AND experiences.id = experience_versions.experience_id
            AND experiences.status = 'published'
        )
    );

-- ------------------------------------------------------------------------------
-- 3. Private Asset Storage Buckets & Ownership Policies
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
(
    'experience-assets',
    'experience-assets',
    false,
    26214400, -- 25 MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a']
),
(
    'experience-thumbnails',
    'experience-thumbnails',
    false,
    5242880, -- 5 MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage path convention: {user_id}/{experience_id}/{asset_filename}
CREATE POLICY "Owners can upload to their personal storage folder"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id IN ('experience-assets', 'experience-thumbnails')
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Owners can update their personal storage objects"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id IN ('experience-assets', 'experience-thumbnails')
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Owners can delete their personal storage objects"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id IN ('experience-assets', 'experience-thumbnails')
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Owners and authorized visitors can read private experience storage"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id IN ('experience-assets', 'experience-thumbnails')
        AND (
            (storage.foldername(name))[1] = auth.uid()::text
            OR EXISTS (
                SELECT 1
                FROM public.experience_assets ea
                JOIN public.experiences e ON e.id = ea.experience_id
                WHERE ea.storage_path = storage.objects.name
                AND e.status = 'published'
            )
        )
    );
