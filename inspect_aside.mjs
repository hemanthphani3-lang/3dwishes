import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:5173/studio/demo', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('canvas', { timeout: 15000 });
  await page.waitForTimeout(2000);

  const collapseBtn = page.locator('button[title="Collapse Panel"]');
  console.log('1. Clicking collapse button...');
  await collapseBtn.click();
  await page.waitForTimeout(1000);

  const expandBtn = page.locator('button[title="Expand Panel"]');
  console.log('2. Clicking expand button...');
  await expandBtn.click();
  await page.waitForTimeout(1000);

  const asideHtml = await page.locator('aside').innerHTML();
  console.log('3. aside HTML length:', asideHtml.length);
  console.log('3. aside HTML snippet:', asideHtml.slice(0, 300));

  const asideBox = await page.locator('aside').boundingBox();
  console.log('4. aside boundingBox:', JSON.stringify(asideBox));

  const viewportBox = await page.locator('.flex-1.flex.relative.overflow-hidden').boundingBox();
  console.log('5. main container boundingBox:', JSON.stringify(viewportBox));

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
