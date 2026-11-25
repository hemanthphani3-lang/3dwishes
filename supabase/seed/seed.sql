-- ==============================================================================
-- INTERACTIVE 3D PERSONAL EXPERIENCE PLATFORM - SEED DATA
-- Seeds initial template (Memory Museum), avatar presets, and platform settings
-- ==============================================================================

-- 1. Flagship Template: Memory Museum
INSERT INTO templates (
    id,
    slug,
    name,
    description,
    category,
    visual_style,
    version,
    scene_config,
    thumbnail_path,
    max_objects,
    max_visitors,
    status
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    'memory-museum',
    'Memory Museum',
    'An elegant, warm ivory architectural sanctuary designed for celebrating personal milestones, memorializing relationships, and sharing moments.',
    'memorial',
    'classical-museum',
    1,
    '{
        "schemaVersion": 1,
        "template": { "slug": "memory-museum", "version": 1 },
        "environment": {
            "lightingPreset": "warm",
            "background": "warm-ivory",
            "musicEnabled": false,
            "ambientVolume": 0.5
        },
        "spawn": { "position": [0, 0, 5], "rotation": [0, 0, 0] },
        "objects": []
    }'::jsonb,
    '/templates/memory-museum/thumbnail.webp',
    100,
    10,
    'published'
) ON CONFLICT (slug) DO NOTHING;

-- 2. Baseline Avatar Presets
INSERT INTO avatar_presets (
    preset_key,
    name,
    config
) VALUES
(
    'avatar-classic-curator',
    'Museum Curator',
    '{
        "preset": "curator",
        "hairStyle": "parted-classic",
        "hairColor": "#2C2219",
        "clothingPreset": "tweed-jacket",
        "clothingColor": "#46372A",
        "skinTone": "#F4D0B4",
        "accessories": ["spectacles-gold"]
    }'::jsonb
),
(
    'avatar-minimal-visitor',
    'Modern Visitor',
    '{
        "preset": "visitor",
        "hairStyle": "neat-short",
        "hairColor": "#1A1816",
        "clothingPreset": "linen-cardigan",
        "clothingColor": "#8E7761",
        "skinTone": "#D2A679",
        "accessories": []
    }'::jsonb
),
(
    'avatar-botanical-stroller',
    'Botanical Explorer',
    '{
        "preset": "explorer",
        "hairStyle": "wavy-shoulder",
        "hairColor": "#5D4037",
        "clothingPreset": "tailored-overcoat",
        "clothingColor": "#263D33",
        "skinTone": "#8D5524",
        "accessories": ["satchel-leather"]
    }'::jsonb
) ON CONFLICT (preset_key) DO NOTHING;

-- 3. Initial Platform Settings
INSERT INTO platform_settings (
    setting_key,
    setting_value,
    description
) VALUES
(
    'max_upload_size_bytes',
    '{"value": 26214400}'::jsonb,
    'Maximum asset upload size limit (25 MB)'
),
(
    'global_max_visitors_per_experience',
    '{"value": 20}'::jsonb,
    'Hard platform visitor limit per experience room'
),
(
    'rate_limits',
    '{
        "invitation_lookups_per_minute": 30,
        "chat_messages_per_second": 3,
        "publish_actions_per_hour": 10
    }'::jsonb,
    'Security rate limits for sensitive operations'
) ON CONFLICT (setting_key) DO NOTHING;
