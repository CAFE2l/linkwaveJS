import { chromium } from '@playwright/test';
const exe = '/home/gabriel/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
await page.goto('http://localhost:3001/u/uicheck', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(800);

const info = await page.evaluate(() => {
  const tilt = document.querySelector('.ut3d-tilt');
  const card = document.querySelector('.ut3d');
  const article = document.querySelector('article');
  return {
    has3d: !!card,
    hasTilt: !!tilt,
    articleTransformStyle: article ? getComputedStyle(article).transformStyle : null,
    tiltTransform: tilt ? getComputedStyle(tilt).transform : null,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    hoverFine: matchMedia('(hover: hover) and (pointer: fine)').matches,
  };
});
console.log('INFO', JSON.stringify(info));

// simulate pointer move over card center-left
const box = await page.locator('.ut3d').boundingBox();
if (box) {
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3, { steps: 5 });
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({
    rx: document.querySelector('.ut3d-tilt')?.style.getPropertyValue('--ut3d-rx'),
    ry: document.querySelector('.ut3d-tilt')?.style.getPropertyValue('--ut3d-ry'),
    glareX: document.querySelector('.ut3d-tilt')?.style.getPropertyValue('--ut3d-glare-x'),
  }));
  console.log('TILT', JSON.stringify(after));
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
}
console.log('ERRORS', JSON.stringify(errors.slice(0, 8)));
await browser.close();
