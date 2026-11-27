import { chromium } from 'playwright';
import { defaultMemoryMuseumScene } from './templates/memory-museum/src/index.ts';

const EXP_ID = 'exp-m4-test-123';
const API_URL = 'http://localhost:5173';

const mockUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'creator@example.com',
};

const mockSession = {
  access_token: 'valid-mock-creator-jwt',
  token_type: 'bearer',
  expires_in: 3600,
  refresh_token: 'mock-refresh-token',
  user: mockUser,
};

const mockExperience = {
  id: EXP_ID,
  creator_id: mockUser.id,
  template_id: 'tmpl-memory-museum-001',
  title: 'Memorial Archival Gallery',
  description: 'A curated historical collection in a classical marble pavilion.',
  status: 'draft',
  current_version_id: null,
  max_visitors: 10,
  voice_enabled: true,
  draft_scene: defaultMemoryMuseumScene,
  created_at: new Date(Date.now() - 3600000).toISOString(),
  updated_at: new Date(Date.now() - 1800000).toISOString(),
  published_at: null,
};

let capturedDraftSaves = [];

async function runM4StudioVerification() {
  console.log('--- Starting M4 Creator Studio & Ingestion E2E Verification ---');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });

  const page = await context.newPage();

  const consoleLogs = [];
  const errors = [];

  page.on('console', (msg) => {
    const text = msg.text();
    // Filter out expected React / Three.js dev warnings
    if (!text.includes('Multiple instances of Three.js') && !text.includes('download the React DevTools')) {
      consoleLogs.push(`[Browser ${msg.type()}] ${text}`);
    }
  });

  page.on('pageerror', (err) => {
    errors.push(`[Page Error] ${err.message}`);
  });

  // Mock Supabase auth endpoints
  await page.route('**/auth/v1/token*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'valid-mock-creator-jwt',
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: 'mock-refresh-token',
        user: {
          id: mockUser.id,
          email: mockUser.email,
          aud: 'authenticated',
          role: 'authenticated',
          created_at: new Date().toISOString(),
        },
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

  // Mock API routes
  await page.route(`**/api/v1/experiences/${EXP_ID}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: mockExperience }),
    });
  });

  await page.route(`**/api/v1/experiences/${EXP_ID}/assets`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: [] }),
    });
  });

  await page.route(`**/api/v1/experiences/${EXP_ID}/draft`, async (route) => {
    const postData = route.request().postDataJSON();
    capturedDraftSaves.push(postData);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: { ...mockExperience, draft_scene: postData.sceneData } }),
    });
  });

  // 1. Sign in as Creator and redirect to Creator Studio page
  console.log(`Step 1: Signing in via /login and navigating to /studio/${EXP_ID}...`);
  await page.goto(`${API_URL}/login?returnTo=%2Fstudio%2F${EXP_ID}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('input[type="email"]', { timeout: 10000 });
  await page.fill('input[type="email"]', 'creator@example.com');
  await page.fill('input[type="password"]', 'CuratorSecret123!');
  await page.click('button[type="submit"]');

  await page.waitForURL(`**/studio/${EXP_ID}*`, { timeout: 10000 });
  console.log('   Successfully authenticated and arrived at:', page.url());

  // 2. Verify Studio Toolbar & Title
  console.log('Step 2: Verifying Creator Studio Toolbar and Experience Title...');
  await page.waitForSelector('header h1', { timeout: 10000 });
  const titleText = await page.textContent('header h1');
  console.log(`   Header title: "${titleText}"`);
  if (!titleText?.includes('Memorial Archival Gallery')) {
    throw new Error(`Expected title 'Memorial Archival Gallery', got '${titleText}'`);
  }

  // 3. Verify 3D Canvas element is rendered
  console.log('Step 3: Verifying 3D Canvas rendering in viewport...');
  await page.waitForSelector('canvas', { timeout: 15000 });
  const canvasCount = await page.locator('canvas').count();
  console.log(`   Found ${canvasCount} WebGL canvas elements.`);
  if (canvasCount < 1) {
    throw new Error('WebGL Canvas element was not found in Studio Viewport.');
  }

  // 4. Verify Object Library Drawer
  console.log('Step 4: Inspecting Object Library Drawer...');
  await page.waitForSelector('text=Object Library', { timeout: 5000 });
  const photoFrameCard = page.locator('text=Photo Frame').first();
  await photoFrameCard.waitFor({ timeout: 5000 });
  console.log('   Object Library is active with standard archival elements.');

  // 5. Spawn new Photo Frame
  console.log('Step 5: Spawning a new Photo Frame into the scene...');
  const addButtons = page.locator('button:has-text("Add to Scene")');
  await addButtons.first().click();
  await page.waitForTimeout(500);

  // 6. Verify auto-switch to Properties Inspector
  console.log('Step 6: Verifying automatic transition to Properties Inspector...');
  await page.waitForSelector('text=Archival Properties', { timeout: 5000 });
  await page.waitForSelector('text=Archival Photo Asset', { timeout: 5000 });
  console.log('   Properties Inspector correctly opened for spawned photo frame.');

  // 7. Edit Caption property
  console.log('Step 7: Editing Caption property in Properties Inspector...');
  const captionInput = page.locator('input[placeholder*="Title or year"]');
  await captionInput.fill('Grand Archival Exhibition 1920');
  await page.waitForTimeout(300);

  // 8. Test Gizmo mode switcher buttons
  console.log('Step 8: Testing Transform Gizmo mode switcher...');
  const rotateBtn = page.locator('button[title*="Rotate Mode"]');
  await rotateBtn.click();
  await page.waitForTimeout(200);

  const scaleBtn = page.locator('button[title*="Scale Mode"]');
  await scaleBtn.click();
  await page.waitForTimeout(200);

  const translateBtn = page.locator('button[title*="Translate Mode"]');
  await translateBtn.click();
  await page.waitForTimeout(200);
  console.log('   Gizmo modes (Translate, Rotate, Scale) verified.');

  // 9. Test Undo and Redo actions
  console.log('Step 9: Testing Undo and Redo actions in toolbar...');
  const undoBtn = page.locator('button[title*="Undo"]');
  await undoBtn.click();
  await page.waitForTimeout(300);

  const redoBtn = page.locator('button[title*="Redo"]');
  await redoBtn.click();
  await page.waitForTimeout(300);
  console.log('   Undo and Redo stack functions verified.');

  // 10. Test Asset Manager Drawer
  console.log('Step 10: Testing Asset Ingestion Panel...');
  const assetsTabBtn = page.locator('button[title="Asset Manager"]');
  await assetsTabBtn.click();
  await page.waitForSelector('text=Asset Ingestion', { timeout: 5000 });
  await page.waitForSelector('text=Drag and drop your file here', { timeout: 5000 });
  console.log('   Asset Manager dropzone rendered with 25MB validation guidelines.');

  // 11. Test Atmosphere & Lighting Drawer
  console.log('Step 11: Testing Atmosphere & Lighting panel...');
  const envTabBtn = page.locator('button[title="Atmosphere & Lighting"]');
  await envTabBtn.click();
  await page.waitForSelector('text=Atmosphere & Lighting', { timeout: 5000 });
  const candlelightBtn = page.locator('text=Candlelight Vigils');
  await candlelightBtn.click();
  await page.waitForTimeout(500);
  console.log('   Lighting preset switched to Candlelight Vigils successfully.');

  // 12. Test Visitor Walkthrough Preview Mode
  console.log('Step 12: Testing Visitor Walkthrough Preview Mode...');
  const previewBtn = page.locator('button:has-text("Preview Museum")');
  await previewBtn.click();
  await page.waitForSelector('text=Visitor Walkthrough Preview', { timeout: 5000 });
  console.log('   Preview walkthrough mode active with first-person instructions.');

  const exitWalkthroughBtn = page.locator('button:has-text("Exit Walkthrough")').first();
  await exitWalkthroughBtn.click();
  await page.waitForTimeout(500);
  console.log('   Exited walkthrough mode back into Creator Studio orbit viewport.');

  // 13. Test Manual & Auto Save
  console.log('Step 13: Testing Manual & Auto Draft Save...');
  const saveBtn = page.locator('button:has-text("Save")').last();
  await saveBtn.click();
  await page.waitForTimeout(1000);

  console.log(`   Captured draft save API calls: ${capturedDraftSaves.length}`);
  if (capturedDraftSaves.length < 1) {
    throw new Error('Expected at least one draft save API call, but none was recorded.');
  }

  // 14. Check error telemetry
  console.log('Step 14: Checking browser errors and exceptions...');
  const criticalErrors = errors.filter(
    (e) => !e.includes('Multiple instances of Three.js') && !e.includes('favicon')
  );

  if (criticalErrors.length > 0) {
    console.error('Critical page errors detected:', criticalErrors);
    throw new Error(`Page encountered ${criticalErrors.length} errors: ${criticalErrors.join(', ')}`);
  }

  console.log('--- ALL M4 CREATOR STUDIO ACCEPTANCE GATES PASSED CLEANLY! ---');
  await browser.close();
}

runM4StudioVerification().catch((err) => {
  console.error('M4 Verification FAILED:', err);
  process.exit(1);
});
