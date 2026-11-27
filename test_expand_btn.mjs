import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:5173/studio/demo', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('canvas', { timeout: 15000 });
  await page.waitForTimeout(2000);

  // Check initial state
  const collapseBtn = page.locator('button[title="Collapse Panel"]');
  console.log('Collapse Panel button exists:', await collapseBtn.count());

  // Click collapse
  await collapseBtn.click();
  await page.waitForTimeout(1000);

  // Now look for Expand Panel button
  const expandBtn = page.locator('button[title="Expand Panel"]');
  console.log('Expand Panel button exists:', await expandBtn.count());
  console.log('Expand Panel is visible:', await expandBtn.isVisible());

  // Click expand
  try {
    await expandBtn.click({ timeout: 3000 });
    console.log('Expand button clicked successfully!');
  } catch (err) {
    console.error('FAILED TO CLICK EXPAND BUTTON:', err);
  }

  await page.waitForTimeout(1000);
  const isAsideOpen = await page.locator('aside').evaluate(el => el.offsetWidth);
  console.log('Sidebar aside width after clicking expand:', isAsideOpen);

  await page.screenshot({ path: 'expand_button_test.png' });
  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
