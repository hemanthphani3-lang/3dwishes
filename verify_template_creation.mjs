import { chromium } from 'playwright';

const WEB_URL = 'http://localhost:5173';

const mockUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'curator@memorysanctuary.com',
};

const mockTemplate = {
  id: '00000000-0000-0000-0000-000000000002',
  slug: 'memory-museum',
  name: 'Memory Museum',
  description: 'A serene neoclassical hall of memories.',
  category: 'museum',
  visual_style: 'minimalist',
  version: 1,
  scene_config: {},
  thumbnail_path: null,
  max_objects: 30,
  max_visitors: 10,
  status: 'published',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

async function runVerification() {
  console.log('=== Starting Template Experience Creation Verification ===\n');
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();

    let capturedCreatePayload = null;

    // Mock Creator Auth routes
    await page.route('**/auth/v1/token*', async (route) => {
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

    await page.route('**/auth/v1/user*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockUser),
      });
    });

    await page.route('**/rest/v1/profiles*', async (route) => {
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

    // Intercept Supabase Templates
    await page.route('**/rest/v1/templates*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([mockTemplate]),
      });
    });

    // Intercept POST /api/v1/experiences to verify proxy and payload
    await page.route('**/api/v1/experiences', async (route) => {
      if (route.request().method() === 'POST') {
        capturedCreatePayload = JSON.parse(route.request().postData() || '{}');
        console.log('[Verification] Intercepted POST /api/v1/experiences with payload:', capturedCreatePayload);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              id: '11111111-2222-3333-4444-555555555555',
              title: capturedCreatePayload.title,
              template_id: capturedCreatePayload.templateId,
              status: 'draft',
            },
          }),
        });
      } else {
        await route.continue();
      }
    });

    // Mock studio load for destination
    await page.route('**/api/v1/experiences/11111111-2222-3333-4444-555555555555', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            id: '11111111-2222-3333-4444-555555555555',
            creator_id: mockUser.id,
            template_id: mockTemplate.id,
            title: 'Memory Museum Experience',
            description: '',
            status: 'draft',
            current_version_id: null,
            max_visitors: 10,
            voice_enabled: true,
            draft_scene: {
              schemaVersion: 1,
              template: { slug: 'memory-museum', version: 1 },
              environment: { lightingPreset: 'warm', background: 'warm-ivory', musicEnabled: false, ambientVolume: 0.5 },
              spawn: { position: [0, 0, 5], rotation: [0, 0, 0] },
              objects: [],
            },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            published_at: null,
          },
        }),
      });
    });

    await page.route('**/api/v1/experiences/11111111-2222-3333-4444-555555555555/assets', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    // Login via UI
    console.log('[Step 1] Logging in via /login?returnTo=%2Ftemplates...');
    await page.goto(`${WEB_URL}/login?returnTo=%2Ftemplates`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('input[type="email"]', { timeout: 10000 });
    await page.fill('input[type="email"]', 'curator@memorysanctuary.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Wait for /templates page to load
    console.log('[Step 2] Awaiting templates discovery page...');
    await page.waitForURL('**/templates*', { timeout: 10000 });
    await page.waitForSelector('text=Template Discovery', { timeout: 10000 });
    console.log('[Step 2 Passed] Template Discovery page loaded.');

    // Inspect template details
    console.log('[Step 3] Opening Template Details Modal...');
    const inspectBtn = page.getByRole('button', { name: /Inspect Template Details/i }).first();
    await inspectBtn.waitFor({ state: 'visible', timeout: 10000 });
    await inspectBtn.click();
    console.log('[Step 3 Passed] Template details opened in modal.');

    // Modal dialog should open
    console.log('[Step 4] Waiting for creation modal...');
    const createBtn = page.getByRole('button', { name: /Create Museum Experience/i }).first();
    await createBtn.waitFor({ state: 'visible', timeout: 5000 });

    // Click Create Experience
    console.log('[Step 5] Clicking Create Museum Experience...');
    await createBtn.click();

    // Verify navigation to studio
    console.log('[Step 6] Awaiting studio navigation...');
    await page.waitForURL('**/studio/11111111-2222-3333-4444-555555555555*', { timeout: 10000 });
    console.log('[Step 6 Passed] Successfully navigated to Studio: ' + page.url());

    // Verify payload
    if (!capturedCreatePayload || capturedCreatePayload.templateId !== mockTemplate.id) {
      throw new Error('Payload mismatch or not captured');
    }
    console.log('[Step 7 Passed] Payload correctly structured: templateId=' + capturedCreatePayload.templateId);

    console.log('\n=== ALL TEMPLATE CREATION CHECKS PASSED SUCCESSFULLY ===');
  } finally {
    await browser.close();
  }
}

runVerification().catch((err) => {
  console.error('\nVerification FAILED:', err);
  process.exit(1);
});
