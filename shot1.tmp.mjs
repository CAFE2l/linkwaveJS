import { chromium } from '@playwright/test';
const exe = '/home/gabriel/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const name = process.argv[2];
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
await page.goto('http://localhost:3001/u/uicheck', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(1000);
// tilt the card for the shot
const box = await page.locator('.ut3d').boundingBox().catch(() => null);
if (box) { await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.3, { steps: 8 }); await page.waitForTimeout(400); }
await page.screenshot({ path: `/tmp/shot-1366-${name}.png` });
await browser.close();
console.log('shot', name);
