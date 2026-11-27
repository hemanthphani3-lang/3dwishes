-- ==============================================================================
-- AVATAR ENGINE: PERSISTENCE, WARDROBE INVENTORY & SAVED OUTFITS
-- Supports customizable 3D personas for Memory Museum
-- ==============================================================================

-- 1. Avatar Profiles Table (holds current equipped loadout per visitor)
CREATE TABLE IF NOT EXISTS public.avatar_profiles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL DEFAULT 'Museum Visitor',
    current_loadout JSONB NOT NULL DEFAULT '{
        "baseBodyId": "curator_base",
        "hairId": "hair_pompadour",
        "topId": "top_suit",
        "bottomId": "bottom_trousers",
        "shoesId": "shoes_oxfords",
        "accessoryId": "acc_glasses",
        "colors": {
            "skin": "#E0AC69",
            "hair": "#1F1A17",
            "top": "#0F172A",
            "bottom": "#1E293B",
            "shoes": "#111827",
            "accent": "#D4AF37"
        }
    }'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Wardrobe Inventory (unlocked modular catalog items per user)
CREATE TABLE IF NOT EXISTS public.avatar_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    item_category TEXT NOT NULL,
    unlocked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_user_item UNIQUE (user_id, item_id)
);

-- 3. Saved Outfits (custom wardrobe presets created by the visitor)
CREATE TABLE IF NOT EXISTS public.avatar_saved_outfits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    loadout JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for performant lookup
CREATE INDEX IF NOT EXISTS idx_avatar_profiles_user_id ON public.avatar_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_avatar_inventory_user_id ON public.avatar_inventory(user_id);
CREATE INDEX IF NOT EXISTS idx_avatar_saved_outfits_user_id ON public.avatar_saved_outfits(user_id);

-- Enable Row Level Security
ALTER TABLE public.avatar_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avatar_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avatar_saved_outfits ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- A. Avatar Profiles: Everyone can read avatar profiles (for multiplayer synchronization); only the owner can modify.
DROP POLICY IF EXISTS "Public can view avatar profiles" ON public.avatar_profiles;
CREATE POLICY "Public can view avatar profiles"
    ON public.avatar_profiles FOR SELECT
    TO authenticated, anon
    USING (true);

DROP POLICY IF EXISTS "Users can upsert own avatar profile" ON public.avatar_profiles;
CREATE POLICY "Users can upsert own avatar profile"
    ON public.avatar_profiles FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- B. Avatar Inventory: Users manage their own inventory.
DROP POLICY IF EXISTS "Users view own inventory" ON public.avatar_inventory;
CREATE POLICY "Users view own inventory"
    ON public.avatar_inventory FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own inventory" ON public.avatar_inventory;
CREATE POLICY "Users insert own inventory"
    ON public.avatar_inventory FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- C. Saved Outfits: Users manage their own saved outfit presets.
DROP POLICY IF EXISTS "Users manage own saved outfits" ON public.avatar_saved_outfits;
CREATE POLICY "Users manage own saved outfits"
    ON public.avatar_saved_outfits FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
