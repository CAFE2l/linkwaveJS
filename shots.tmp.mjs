import { chromium } from '@playwright/test';
const base = 'http://localhost:3001';
const widths = [1920, 1366, 768, 390];
const browser = await chromium.launch({ executablePath: '/home/gabriel/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell' });
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(`${base}/u/uicheck`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `/tmp/shot-${w}.png`, fullPage: false });
  await page.close();
}
await browser.close();
console.log('done');
