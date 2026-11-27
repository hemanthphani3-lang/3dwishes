import { chromium } from 'playwright';
import { defaultMemoryMuseumScene } from './templates/memory-museum/src/index.ts';

const EXP_ID = '00000000-0000-0000-0000-000000000001';
const WEB_URL = 'http://localhost:5173';

const mockUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'curator@memorysanctuary.com',
};

const mockExperience = {
  id: EXP_ID,
  creator_id: mockUser.id,
  template_id: '00000000-0000-0000-0000-000000000002',
  title: 'Memorial Archival Sanctuary',
  description: 'An architectural 3D gallery dedicated to preserved historical memories.',
  status: 'draft',
  current_version_id: null,
  max_visitors: 10,
  voice_enabled: true,
  draft_scene: defaultMemoryMuseumScene,
  created_at: new Date(Date.now() - 3600000).toISOString(),
  updated_at: new Date(Date.now() - 1800000).toISOString(),
  published_at: null,
};

let capturedPublishCall = false;
let capturedRollbackCall = false;
let mockPublishedVersions = [];
let mockInvitations = [];

async function runM5VisitorVerification() {
  console.log('=== Starting M5 Publishing, Versions & Visitor Experience E2E Verification ===\n');
  const browser = await chromium.launch({ headless: true });

  try {
    // =========================================================================
    // PART 1: Creator Publishes Experience & Generates Invitation
    // =========================================================================
    console.log('[Step 1] Initializing Creator Studio session...');
    const creatorContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const creatorPage = await creatorContext.newPage();

    // Mock Creator Auth routes
    await creatorPage.route('**/auth/v1/token*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'valid-creator-jwt',
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh-token',
          user: mockUser,
        }),
      });
    });

    await creatorPage.route('**/auth/v1/user*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockUser),
      });
    });

    // Mock Experience endpoints for Creator
    await creatorPage.route(`**/api/v1/experiences/${EXP_ID}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: mockExperience }),
      });
    });

    await creatorPage.route(`**/api/v1/experiences/${EXP_ID}/assets`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    await creatorPage.route(`**/api/v1/experiences/${EXP_ID}/publish`, async (route) => {
      capturedPublishCall = true;
      const newVersion = {
        id: 'ver-snapshot-001',
        version_number: 1,
        created_at: new Date().toISOString(),
      };
      mockPublishedVersions.push(newVersion);
      mockExperience.status = 'published';
      mockExperience.current_version_id = newVersion.id;
      mockExperience.published_at = newVersion.created_at;

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            version: newVersion,
            experience: mockExperience,
          },
        }),
      });
    });

    await creatorPage.route(`**/api/v1/experiences/${EXP_ID}/invitations*`, async (route) => {
      if (route.request().method() === 'POST') {
        const newInvite = {
          id: 'inv-code-001',
          experienceId: EXP_ID,
          code: 'MUSE-7K9P2Q',
          token: 'token-abc123xyz',
          expiresAt: new Date(Date.now() + 168 * 3600 * 1000).toISOString(),
          createdAt: new Date().toISOString(),
        };
        mockInvitations.push({
          id: newInvite.id,
          experience_id: EXP_ID,
          status: 'active',
          expires_at: newInvite.expiresAt,
          created_at: newInvite.createdAt,
        });
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: newInvite }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: mockInvitations }),
        });
      }
    });

    await creatorPage.route(`**/api/v1/experiences/${EXP_ID}/versions`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: mockPublishedVersions }),
      });
    });

    await creatorPage.route(`**/api/v1/experiences/${EXP_ID}/rollback`, async (route) => {
      capturedRollbackCall = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            experienceId: EXP_ID,
            restoredVersion: 1,
            draftScene: defaultMemoryMuseumScene,
          },
        }),
      });
    });

    await creatorPage.route('**/rest/v1/profiles*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: mockUser.id,
          display_name: 'Master Curator',
          avatar_config: { preset: 'curator-classic' },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      });
    });

    // Authenticate creator in browser context
    await creatorPage.goto(`${WEB_URL}/login?returnTo=%2Fstudio%2F${EXP_ID}`, { waitUntil: 'domcontentloaded' });
    await creatorPage.waitForSelector('input[type="email"]', { timeout: 10000 });
    await creatorPage.fill('input[type="email"]', 'curator@memorysanctuary.com');
    await creatorPage.fill('input[type="password"]', 'Password123!');
    await creatorPage.click('button[type="submit"]');

    // Wait for studio to load
    await creatorPage.waitForURL(`**/studio/${EXP_ID}*`, { timeout: 10000 });
    await creatorPage.waitForSelector('header h1', { timeout: 10000 });
    console.log('✓ Creator Studio loaded successfully.');

    // Click "Publish" button in toolbar
    console.log('[Step 2] Opening Publish Modal and verifying checklist...');
    await creatorPage.click('button[title="Publish Experience Snapshot"]');
    await creatorPage.waitForSelector('h2:has-text("Publish Experience")', { timeout: 5000 });
    console.log('✓ Publish modal opened.');

    // Verify readiness checklist
    const hasCapacityCheck = await creatorPage.locator('text=Exhibit capacity').isVisible();
    if (!hasCapacityCheck) throw new Error('Missing exhibit capacity checklist item');
    console.log('✓ Readiness checklist validated.');

    // Click "Publish Experience Now"
    console.log('[Step 3] Publishing experience snapshot...');
    await creatorPage.click('button:has-text("Publish Experience Now")');
    await creatorPage.waitForSelector('text=Your experience is published and live!', { timeout: 5000 });
    if (!capturedPublishCall) throw new Error('Publish API was not invoked');
    console.log('✓ Experience published. Public visitor URL generated.');

    // Generate Invitation Code
    console.log('[Step 4] Generating shareable invitation code...');
    await creatorPage.click('button:has-text("+ Generate Code")');
    await creatorPage.waitForSelector('text=MUSE-7K9P2Q', { timeout: 5000 });
    console.log('✓ Invitation code MUSE-7K9P2Q generated and rendered.');

    // Close Publish Modal
    await creatorPage.click('button:has-text("Close")');

    // Open Version History Modal
    console.log('[Step 5] Inspecting Version History...');
    await creatorPage.click('button[title="Version History & Rollback"]');
    await creatorPage.waitForSelector('h2:has-text("Version History")', { timeout: 5000 });
    await creatorPage.waitForSelector('text=Release Version 1', { timeout: 5000 });
    console.log('✓ Version History displays published Release Version 1.');
    await creatorPage.click('button:has-text("Close")');

    // =========================================================================
    // PART 2: Completely Unauthenticated / Guest Visitor Explores 3D Museum
    // =========================================================================
    console.log('\n[Step 6] Launching clean unauthenticated visitor session...');
    const visitorContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const visitorPage = await visitorContext.newPage();

    visitorPage.on('console', (msg) => {
      const text = msg.text();
      if (!text.includes('Multiple instances of Three.js') && !text.includes('download the React DevTools')) {
        console.log(`[Visitor Page ${msg.type()}] ${text}`);
      }
    });

    visitorPage.on('pageerror', (err) => {
      console.error(`[Visitor Page Error] ${err.message}`);
    });

    // Mock public endpoints for Visitor
    await visitorPage.route(`**/api/v1/experiences/${EXP_ID}/public`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            experience: {
              id: EXP_ID,
              title: 'Memorial Archival Sanctuary',
              description: 'An architectural 3D gallery dedicated to preserved historical memories.',
              status: 'published',
              maxVisitors: 10,
              voiceEnabled: true,
              publishedAt: new Date().toISOString(),
            },
            currentVersion: {
              id: 'ver-snapshot-001',
              versionNumber: 1,
              sceneData: defaultMemoryMuseumScene,
              createdAt: new Date().toISOString(),
            },
            creator: {
              id: mockUser.id,
              displayName: 'Archival Curator',
              avatarConfig: null,
            },
          },
        }),
      });
    });

    await visitorPage.route('**/api/v1/invitations/validate*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            invitationId: 'inv-code-001',
            experienceId: EXP_ID,
            expiresAt: new Date(Date.now() + 168 * 3600 * 1000).toISOString(),
            experience: {
              id: EXP_ID,
              title: 'Memorial Archival Sanctuary',
              description: 'An architectural 3D gallery',
              status: 'published',
              maxVisitors: 10,
            },
          },
        }),
      });
    });

    // Navigate to Public Visitor URL: /e/:id
    console.log('[Step 7] Navigating to Public URL: /e/' + EXP_ID);
    await visitorPage.goto(`${WEB_URL}/e/${EXP_ID}`);

    // Verify visitor is NOT redirected to login
    await visitorPage.waitForURL(`**/e/${EXP_ID}`, { timeout: 10000 });
    console.log('✓ Unauthenticated visitor granted direct access to published experience without login.');

    // Verify 3D Canvas element rendered
    await visitorPage.waitForSelector('canvas', { timeout: 10000 });
    console.log('✓ 3D WebGL Canvas mounted and rendering published scene snapshot.');

    // Verify Visitor HUD Elements
    await visitorPage.waitForSelector('h1:has-text("Memorial Archival Sanctuary")', { timeout: 5000 });
    await visitorPage.waitForSelector('span:has-text("Archival Curator")', { timeout: 5000 });
    await visitorPage.waitForSelector('button[title="Copy shareable link"]', { timeout: 5000 });
    console.log('✓ Visitor HUD verified: Title, Curator attribution, and Share controls active.');

    // Verify Navigation Help Guide
    console.log('[Step 8] Testing Visitor Navigation Guide & Help Modal...');
    await visitorPage.click('button[title="Controls & Navigation Guide"]');
    await visitorPage.waitForSelector('h3:has-text("Visitor Navigation Guide")', { timeout: 5000 });
    await visitorPage.click('button:has-text("Got it")', { force: true });
    console.log('✓ Controls modal opened and dismissed.');

    // =========================================================================
    // PART 3: Public Invitation Join Flow
    // =========================================================================
    console.log('\n[Step 9] Testing Public Invitation Join Page (/join)...');
    await visitorPage.goto(`${WEB_URL}/join`);
    await visitorPage.waitForSelector('h1:has-text("Enter Museum Invitation")', { timeout: 5000 });

    await visitorPage.fill('input[placeholder="e.g. MUSE-7K9P2Q"]', 'MUSE-7K9P2Q');
    await visitorPage.click('button:has-text("Enter Experience")');

    // Should redirect to /e/:id
    await visitorPage.waitForURL(`**/e/${EXP_ID}`, { timeout: 10000 });
    console.log('✓ Invitation code validated and visitor successfully routed into experience.');

    // =========================================================================
    // PART 4: Creator Rollback Verification
    // =========================================================================
    console.log('\n[Step 10] Testing Creator Version Rollback...');
    await creatorPage.click('button[title="Version History & Rollback"]');
    await creatorPage.waitForSelector('text=Release Version 1', { timeout: 5000 });

    // Handle confirm dialog
    creatorPage.once('dialog', async (dialog) => {
      await dialog.accept();
    });

    await creatorPage.click('button:has-text("Rollback")');
    await creatorPage.waitForSelector('text=Successfully restored draft scene', { timeout: 5000 });
    if (!capturedRollbackCall) throw new Error('Rollback API was not invoked');
    console.log('✓ Rollback verified: Draft scene restored to Version 1 snapshot.');

    console.log('\n=================================================================');
    console.log('🎉 ALL 10 MILESTONE 5 VERIFICATION STEPS PASSED SUCCESSFULLY! 🎉');
    console.log('=================================================================\n');
  } finally {
    await browser.close();
  }
}

runM5VisitorVerification().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
});
