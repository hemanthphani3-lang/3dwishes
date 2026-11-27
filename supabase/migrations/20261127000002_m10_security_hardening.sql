-- ==============================================================================
-- MILESTONE 10: PRODUCTION SECURITY HARDENING & RLS POLICY AUDIT
-- Source of truth: Master PRD & Engineering Specification v1.0 (M10)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Tighten Invitations RLS (Prevent Table Enumeration)
-- Direct client access cannot table-scan active invitations.
-- Verification is performed exclusively through the rate-limited API endpoint.
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can validate active invitations" ON public.invitations;

-- Ensure creators can manage their invitations
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'invitations' 
        AND policyname = 'Creators manage experience invitations'
    ) THEN
        CREATE POLICY "Creators manage experience invitations"
            ON public.invitations FOR ALL
            TO authenticated
            USING (auth.uid() = created_by)
            WITH CHECK (auth.uid() = created_by);
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 2. Experience Visitors RLS
-- Visitors can record their visits; creators can view their experience visitor logs.
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can record visits" ON public.experience_visitors;
CREATE POLICY "Users can record visits"
    ON public.experience_visitors FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Creators can view visitor rosters" ON public.experience_visitors;
CREATE POLICY "Creators can view visitor rosters"
    ON public.experience_visitors FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id
        OR EXISTS (
            SELECT 1 FROM public.experiences
            WHERE experiences.id = experience_visitors.experience_id
            AND experiences.creator_id = auth.uid()
        )
    );

-- ------------------------------------------------------------------------------
-- 3. Experience Interactions RLS
-- Log interactions with frames, plaques, and audio players safely.
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can record interactions" ON public.experience_interactions;
CREATE POLICY "Users can record interactions"
    ON public.experience_interactions FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users and creators can view interactions" ON public.experience_interactions;
CREATE POLICY "Users and creators can view interactions"
    ON public.experience_interactions FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id
        OR EXISTS (
            SELECT 1 FROM public.experiences
            WHERE experiences.id = experience_interactions.experience_id
            AND experiences.creator_id = auth.uid()
        )
    );

-- ------------------------------------------------------------------------------
-- 4. Public Anonymous Access to Discovery Templates & Avatar Presets
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anon can view published templates" ON public.templates;
CREATE POLICY "Anon can view published templates"
    ON public.templates FOR SELECT
    TO anon
    USING (status = 'published');

DROP POLICY IF EXISTS "Anon can view active avatar presets" ON public.avatar_presets;
CREATE POLICY "Anon can view active avatar presets"
    ON public.avatar_presets FOR SELECT
    TO anon
    USING (is_active = true);

-- ------------------------------------------------------------------------------
-- 5. Immutability Guard: Prevent updates or deletions of published experience versions
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Creators can view and create versions" ON public.experience_versions;
CREATE POLICY "Creators can view and create versions"
    ON public.experience_versions FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Creators can view their own versions" ON public.experience_versions;
CREATE POLICY "Creators can view their own versions"
    ON public.experience_versions FOR SELECT
    TO authenticated
    USING (auth.uid() = created_by);

-- Verify RLS is enabled across all 16 core tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports_and_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avatar_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_processing_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
