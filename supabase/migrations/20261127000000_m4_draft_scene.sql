-- ==============================================================================
-- M4 MIGRATION: DRAFT SCENE COLUMN & CREATOR STUDIO RLS POLICIES
-- Source of truth: Master PRD & Engineering Specification v1.0 (M4)
-- ==============================================================================

-- 1. Add draft_scene column to experiences table
ALTER TABLE public.experiences
ADD COLUMN IF NOT EXISTS draft_scene JSONB;

-- 2. Experience CRUD RLS Policies
DROP POLICY IF EXISTS "Creators can insert their own experiences" ON public.experiences;
CREATE POLICY "Creators can insert their own experiences"
    ON public.experiences FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Creators can update their own experiences" ON public.experiences;
CREATE POLICY "Creators can update their own experiences"
    ON public.experiences FOR UPDATE
    TO authenticated
    USING (auth.uid() = creator_id)
    WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Creators can select their own experiences" ON public.experiences;
CREATE POLICY "Creators can select their own experiences"
    ON public.experiences FOR SELECT
    TO authenticated
    USING (auth.uid() = creator_id OR status = 'published');

-- 3. Experience Assets RLS Policies
DROP POLICY IF EXISTS "Creators can insert assets for their experiences" ON public.experience_assets;
CREATE POLICY "Creators can insert assets for their experiences"
    ON public.experience_assets FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = owner_id
        AND EXISTS (
            SELECT 1 FROM public.experiences
            WHERE experiences.id = experience_assets.experience_id
            AND experiences.creator_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Creators can select assets for their experiences" ON public.experience_assets;
CREATE POLICY "Creators can select assets for their experiences"
    ON public.experience_assets FOR SELECT
    TO authenticated
    USING (
        auth.uid() = owner_id
        OR EXISTS (
            SELECT 1 FROM public.experiences
            WHERE experiences.id = experience_assets.experience_id
            AND experiences.status = 'published'
        )
    );

DROP POLICY IF EXISTS "Creators can update assets for their experiences" ON public.experience_assets;
CREATE POLICY "Creators can update assets for their experiences"
    ON public.experience_assets FOR UPDATE
    TO authenticated
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Creators can delete assets for their experiences" ON public.experience_assets;
CREATE POLICY "Creators can delete assets for their experiences"
    ON public.experience_assets FOR DELETE
    TO authenticated
    USING (auth.uid() = owner_id);
