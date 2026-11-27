-- ==============================================================================
-- Milestone 5: Publishing, Versions, Invitations & Public Visitor RLS Policies
-- ==============================================================================

-- 1. Allow anonymous visitors to read published experiences
CREATE POLICY "Anon visitors can read published experiences"
    ON experiences FOR SELECT
    TO anon
    USING (status = 'published');

-- 2. Allow anonymous visitors to read versions of published experiences
CREATE POLICY "Anon visitors can read versions of published experiences"
    ON experience_versions FOR SELECT
    TO anon
    USING (
        EXISTS (
            SELECT 1 FROM experiences
            WHERE experiences.id = experience_versions.experience_id
            AND experiences.status = 'published'
        )
    );

-- 3. Allow anonymous visitors to read assets of published experiences
CREATE POLICY "Anon visitors can read assets for published experiences"
    ON experience_assets FOR SELECT
    TO anon
    USING (
        EXISTS (
            SELECT 1 FROM experiences
            WHERE experiences.id = experience_assets.experience_id
            AND experiences.status = 'published'
        )
    );

-- 4. Allow anonymous visitors to read curator profiles
CREATE POLICY "Anon visitors can view curator profiles"
    ON profiles FOR SELECT
    TO anon
    USING (
        EXISTS (
            SELECT 1 FROM experiences
            WHERE experiences.creator_id = profiles.id
            AND experiences.status = 'published'
        )
    );

-- 5. Allow anonymous and authenticated users to validate active invitations
CREATE POLICY "Anyone can validate active invitations"
    ON invitations FOR SELECT
    TO anon, authenticated
    USING (
        status = 'active'
        AND (expires_at IS NULL OR expires_at > now())
    );

-- 6. Ensure creators can view and manage all their invitations
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'invitations' 
        AND policyname = 'Creators can manage invitations'
    ) THEN
        CREATE POLICY "Creators can manage invitations"
            ON invitations FOR ALL
            TO authenticated
            USING (auth.uid() = created_by)
            WITH CHECK (auth.uid() = created_by);
    END IF;
END $$;
