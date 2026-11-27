import { test, expect } from '@playwright/test';

test.describe('Milestone 9 (M9) — Memory Museum Flagship Multi-User Journey', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
  const EXPERIENCE_ID = '0cfeef09-556a-4cfb-bad4-6451fb2399f6';

  test('executes complete end-to-end multi-user journey between User A (Creator) and User B (Visitor)', async ({ browser }) => {
    // Context A: User A (Creator Session)
    const contextA = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      permissions: ['microphone'],
    });
    const pageA = await contextA.newPage();

    // Context B: User B (Visitor Session)
    const contextB = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      permissions: ['microphone'],
    });
    const pageB = await contextB.newPage();

    // ------------------------------------------------------------------------
    // Step 1: User A enters Creator Studio for Memory Museum
    // ------------------------------------------------------------------------
    await pageA.goto(`${BASE_URL}/creator/preview`);
    await pageA.waitForSelector('canvas', { timeout: 15000 });
    await expect(pageA.locator('canvas')).toBeVisible();

    // Verify Creator Studio Navigation & Tools
    await expect(pageA.locator('text=Creator Avatar')).toBeVisible({ timeout: 10000 });
    await expect(pageA.locator('text=Orbit View')).toBeVisible();

    // ------------------------------------------------------------------------
    // Step 2: User B receives invitation link & enters the Memory Sanctuary
    // ------------------------------------------------------------------------
    await pageB.goto(`${BASE_URL}/visitor/${EXPERIENCE_ID}`);
    await pageB.waitForSelector('canvas', { timeout: 15000 });
    await expect(pageB.locator('canvas')).toBeVisible();

    // Verify Museum Title, Curator badge & Visitor HUD
    await expect(pageB.locator('text=The Memory Sanctuary')).toBeVisible({ timeout: 10000 });
    await expect(pageB.locator('text=Curator')).toBeVisible();

    // ------------------------------------------------------------------------
    // Step 3: User B customizes their 3D Avatar
    // ------------------------------------------------------------------------
    const customizeAvatarBtn = pageB.locator('button[title="Customize Visitor Avatar"]');
    await expect(customizeAvatarBtn).toBeVisible({ timeout: 5000 });
    await customizeAvatarBtn.click();

    // Verify Avatar Modal opens with presets
    await expect(pageB.locator('text=Choose Your Avatar')).toBeVisible({ timeout: 5000 });
    const botanicalPreset = pageB.locator('button:has-text("Botanical Explorer")');
    if (await botanicalPreset.isVisible()) {
      await botanicalPreset.click();
    }
    const saveAvatarBtn = pageB.locator('button:has-text("Save Avatar")');
    await expect(saveAvatarBtn).toBeVisible();
    await saveAvatarBtn.click();

    // ------------------------------------------------------------------------
    // Step 4: User A enters the live experience as Creator to meet User B
    // ------------------------------------------------------------------------
    await pageA.goto(`${BASE_URL}/visitor/${EXPERIENCE_ID}`);
    await pageA.waitForSelector('canvas', { timeout: 15000 });

    // Allow Colyseus WebSocket state to synchronize
    await pageB.waitForTimeout(3000);

    // ------------------------------------------------------------------------
    // Step 5: User B opens Chat HUD and sends a message to User A
    // ------------------------------------------------------------------------
    const chatBtnB = pageB.locator('button:has-text("Gallery Chat")');
    await expect(chatBtnB).toBeVisible({ timeout: 5000 });
    await chatBtnB.click();

    const chatInputB = pageB.locator('input[placeholder*="reflection"]');
    await expect(chatInputB).toBeVisible({ timeout: 5000 });
    await chatInputB.fill('The limestone architecture in this museum is breathtaking!');
    await chatInputB.press('Enter');

    // Verify message appears in User B's feed
    await expect(pageB.locator('text=The limestone architecture in this museum is breathtaking!')).toBeVisible({ timeout: 5000 });

    // ------------------------------------------------------------------------
    // Step 6: User A receives User B's message in real time and replies
    // ------------------------------------------------------------------------
    const chatBtnA = pageA.locator('button:has-text("Gallery Chat")');
    await expect(chatBtnA).toBeVisible({ timeout: 5000 });
    await chatBtnA.click();

    // Verify User A received User B's broadcast
    await expect(pageA.locator('text=The limestone architecture in this museum is breathtaking!')).toBeVisible({ timeout: 8000 });

    // User A replies
    const chatInputA = pageA.locator('input[placeholder*="reflection"]');
    await chatInputA.fill('Welcome to the Summer Sanctuary! Check out the Eastern Corridor.');
    await chatInputA.press('Enter');

    // ------------------------------------------------------------------------
    // Step 7: User B receives User A's response instantly
    // ------------------------------------------------------------------------
    await expect(pageB.locator('text=Welcome to the Summer Sanctuary! Check out the Eastern Corridor.')).toBeVisible({ timeout: 6000 });

    // ------------------------------------------------------------------------
    // Step 8: Disconnect & Reconnect Resilience
    // ------------------------------------------------------------------------
    // User A leaves the session
    await pageA.close();
    await pageB.waitForTimeout(1500);

    // User B continues exploring uninterrupted
    await expect(pageB.locator('canvas')).toBeVisible();

    // User A reconnects
    const pageA2 = await contextA.newPage();
    await pageA2.goto(`${BASE_URL}/visitor/${EXPERIENCE_ID}`);
    await pageA2.waitForSelector('canvas', { timeout: 15000 });
    await expect(pageA2.locator('canvas')).toBeVisible();

    await contextA.close();
    await contextB.close();
  });
});
