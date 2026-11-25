-- ==============================================================================
-- INTERACTIVE 3D PERSONAL EXPERIENCE PLATFORM - CORE SCHEMA MIGRATION
-- Source of truth: Master PRD & Engineering Specification v1.0 (Sections 7-10)
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Function for updated_at timestamps
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 8.1 profiles
-- ------------------------------------------------------------------------------
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id)
        ON DELETE CASCADE,

    display_name TEXT NOT NULL
        CHECK (char_length(display_name) BETWEEN 2 AND 30),

    avatar_config JSONB NOT NULL DEFAULT '{}'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION handle_updated_at();

-- ------------------------------------------------------------------------------
-- 8.2 templates
-- ------------------------------------------------------------------------------
CREATE TABLE templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,

    category TEXT NOT NULL,
    visual_style TEXT NOT NULL,

    version INTEGER NOT NULL DEFAULT 1,

    scene_config JSONB NOT NULL,

    thumbnail_path TEXT,

    max_objects INTEGER NOT NULL DEFAULT 100
        CHECK (max_objects > 0),

    max_visitors INTEGER NOT NULL DEFAULT 10
        CHECK (max_visitors > 0),

    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_templates_updated_at
    BEFORE UPDATE ON templates
    FOR EACH ROW
    EXECUTE FUNCTION handle_updated_at();

-- ------------------------------------------------------------------------------
-- 8.3 experiences
-- ------------------------------------------------------------------------------
CREATE TABLE experiences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    creator_id UUID NOT NULL REFERENCES profiles(id),

    template_id UUID NOT NULL REFERENCES templates(id),

    title TEXT NOT NULL,
    description TEXT,

    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived', 'deleted')),

    current_version_id UUID,

    max_visitors INTEGER NOT NULL DEFAULT 10
        CHECK (max_visitors > 0),

    voice_enabled BOOLEAN NOT NULL DEFAULT true,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_at TIMESTAMPTZ
);

CREATE INDEX experiences_creator_idx
    ON experiences(creator_id);

CREATE INDEX experiences_status_idx
    ON experiences(status);

CREATE TRIGGER set_experiences_updated_at
    BEFORE UPDATE ON experiences
    FOR EACH ROW
    EXECUTE FUNCTION handle_updated_at();

-- ------------------------------------------------------------------------------
-- 8.4 experience_versions
-- ------------------------------------------------------------------------------
CREATE TABLE experience_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    experience_id UUID NOT NULL REFERENCES experiences(id)
        ON DELETE CASCADE,

    version_number INTEGER NOT NULL,

    scene_data JSONB NOT NULL,

    created_by UUID NOT NULL REFERENCES profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    UNIQUE (experience_id, version_number),
    UNIQUE (id, experience_id)
);

CREATE INDEX experience_versions_experience_idx
    ON experience_versions(experience_id, version_number DESC);

-- Composite foreign key constraint ensuring current_version_id references this exact experience
ALTER TABLE experiences
ADD CONSTRAINT experiences_current_version_fk
FOREIGN KEY (current_version_id, id)
REFERENCES experience_versions(id, experience_id);

-- ------------------------------------------------------------------------------
-- 8.5 experience_assets
-- ------------------------------------------------------------------------------
CREATE TABLE experience_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    experience_id UUID NOT NULL REFERENCES experiences(id)
        ON DELETE CASCADE,

    owner_id UUID NOT NULL REFERENCES profiles(id),

    asset_type TEXT NOT NULL
        CHECK (asset_type IN ('image', 'audio')),

    storage_path TEXT NOT NULL UNIQUE,

    mime_type TEXT NOT NULL,

    file_size BIGINT NOT NULL
        CHECK (file_size > 0),

    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    processing_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            processing_status IN (
                'pending',
                'processing',
                'ready',
                'failed'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX experience_assets_experience_idx
    ON experience_assets(experience_id);

CREATE INDEX experience_assets_owner_idx
    ON experience_assets(owner_id);

-- ------------------------------------------------------------------------------
-- 8.6 invitations
-- ------------------------------------------------------------------------------
CREATE TABLE invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    experience_id UUID NOT NULL REFERENCES experiences(id)
        ON DELETE CASCADE,

    code_hash TEXT NOT NULL UNIQUE,

    token_hash TEXT NOT NULL UNIQUE,

    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked')),

    expires_at TIMESTAMPTZ,

    created_by UUID NOT NULL REFERENCES profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX invitations_experience_idx
    ON invitations(experience_id);

-- ------------------------------------------------------------------------------
-- 8.7 experience_visitors (historical records)
-- ------------------------------------------------------------------------------
CREATE TABLE experience_visitors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    experience_id UUID NOT NULL REFERENCES experiences(id)
        ON DELETE CASCADE,

    user_id UUID NOT NULL REFERENCES profiles(id)
        ON DELETE CASCADE,

    first_joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    total_visits INTEGER NOT NULL DEFAULT 1,

    UNIQUE (experience_id, user_id)
);

CREATE INDEX experience_visitors_user_idx
    ON experience_visitors(user_id);

-- ------------------------------------------------------------------------------
-- 8.8 experience_messages
-- ------------------------------------------------------------------------------
CREATE TABLE experience_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    experience_id UUID NOT NULL REFERENCES experiences(id)
        ON DELETE CASCADE,

    sender_id UUID NOT NULL REFERENCES profiles(id),

    content TEXT NOT NULL
        CHECK (char_length(content) BETWEEN 1 AND 1000),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX experience_messages_history_idx
    ON experience_messages(experience_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 8.9 experience_permissions
-- ------------------------------------------------------------------------------
CREATE TABLE experience_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    experience_id UUID NOT NULL REFERENCES experiences(id)
        ON DELETE CASCADE,

    user_id UUID NOT NULL REFERENCES profiles(id)
        ON DELETE CASCADE,

    permission TEXT NOT NULL
        CHECK (permission IN ('blocked', 'muted')),

    created_by UUID NOT NULL REFERENCES profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    UNIQUE (experience_id, user_id, permission)
);

CREATE INDEX experience_permissions_lookup_idx
    ON experience_permissions(experience_id, user_id);

-- ------------------------------------------------------------------------------
-- 8.10 reports_and_moderation
-- ------------------------------------------------------------------------------
CREATE TABLE reports_and_moderation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    reporter_id UUID NOT NULL REFERENCES profiles(id),

    experience_id UUID REFERENCES experiences(id),

    reported_user_id UUID REFERENCES profiles(id),

    report_type TEXT NOT NULL,

    description TEXT,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'reviewing', 'resolved', 'dismissed')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX reports_status_idx
    ON reports_and_moderation(status);

-- ------------------------------------------------------------------------------
-- 8.11 Additional Required Tables
-- ------------------------------------------------------------------------------

CREATE TABLE experience_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    experience_id UUID NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    object_id TEXT NOT NULL,
    interaction_type TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE experience_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    experience_id UUID NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, experience_id)
);

CREATE TABLE avatar_presets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    preset_key TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    config JSONB NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE asset_processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES experience_assets(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE platform_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT NOT NULL UNIQUE,
    setting_value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports_and_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE avatar_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_processing_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: Anyone authenticated can view profiles, users can only update their own
CREATE POLICY "Profiles are viewable by authenticated users"
    ON profiles FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Users can update their own profile"
    ON profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id);

-- Templates: Published templates are viewable by all authenticated users
CREATE POLICY "Templates viewable when published"
    ON templates FOR SELECT
    TO authenticated
    USING (status = 'published');

-- Experiences: Creators have full access to their own experiences; published experiences viewable by visitors
CREATE POLICY "Creators have full access to their experiences"
    ON experiences FOR ALL
    TO authenticated
    USING (auth.uid() = creator_id);

CREATE POLICY "Visitors can read published experiences"
    ON experiences FOR SELECT
    TO authenticated
    USING (status = 'published');

-- Experience Versions: Viewable if creator or published
CREATE POLICY "Creators can view and create versions"
    ON experience_versions FOR ALL
    TO authenticated
    USING (auth.uid() = created_by);

-- Experience Assets: Owners can manage their assets; visitors can read assets of published experiences
CREATE POLICY "Asset owners can manage assets"
    ON experience_assets FOR ALL
    TO authenticated
    USING (auth.uid() = owner_id);

CREATE POLICY "Visitors can read assets for published experiences"
    ON experience_assets FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM experiences
            WHERE experiences.id = experience_assets.experience_id
            AND experiences.status = 'published'
        )
    );

-- Invitations: Creators can manage their invitations; visitors read via privileged API
CREATE POLICY "Creators manage experience invitations"
    ON invitations FOR ALL
    TO authenticated
    USING (auth.uid() = created_by);

-- Experience Messages: Viewable by experience participants; writable by authenticated users
CREATE POLICY "Experience participants can view messages"
    ON experience_messages FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM experiences
            WHERE experiences.id = experience_messages.experience_id
            AND (experiences.status = 'published' OR experiences.creator_id = auth.uid())
        )
    );

CREATE POLICY "Participants can insert messages"
    ON experience_messages FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = sender_id);

-- Experience Permissions: Only creators can view/manage permissions for their experience
CREATE POLICY "Creators manage experience permissions"
    ON experience_permissions FOR ALL
    TO authenticated
    USING (auth.uid() = created_by);

-- Bookmarks: Users manage their own bookmarks
CREATE POLICY "Users manage their bookmarks"
    ON experience_bookmarks FOR ALL
    TO authenticated
    USING (auth.uid() = user_id);

-- Avatar Presets: Publicly readable by all authenticated users
CREATE POLICY "Avatar presets are viewable"
    ON avatar_presets FOR SELECT
    TO authenticated
    USING (is_active = true);
