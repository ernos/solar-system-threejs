import { chromium } from 'playwright-core';

const EXE = process.env.PWSHELL || 'C:/Users/Administrator/AppData/Local/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-win64/chrome-headless-shell.exe';

const browser = await chromium.launch({ executablePath: EXE, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

await page.goto('file:///C:/Users/Administrator/Desktop/solarsystem/index.html');
await page.waitForTimeout(2500); // let textures/CDN settle and a few animation frames run

// 1. Canvas exists and is being rendered (frame loop alive)?
const renderOk = await page.evaluate(() => {
  const cv = document.querySelector('canvas');
  if (!cv) return false;
  // read pixel after rAF — if renderer rendered, not all black / not transparent
  const gl = cv.getContext('webgl2') || cv.getContext('webgl') || null;
  return !!gl && !gl.isContextLost();
});

// check the loading overlay is gone
const loadingGone = await page.evaluate(() => !document.getElementById('loading'));

await page.screenshot({ path: 'verify1_initial.png' });

// 2. Wheel zoom in/out changes camera radius (expose via debug hook if present)
const before = await page.evaluate(() => ({ x: window.__dbg?.cam?.radius ?? null }));
await page.mouse.wheel(0, -300); // zoom in
await page.waitForTimeout(400);
const afterIn = await page.evaluate(() => window.__dbg?.cam?.radius ?? null);

// 3. Click on the Sun near center of screen -> should follow + info panel
await page.mouse.click(640, 400);
await page.waitForTimeout(800);
const sunState = await page.evaluate(() => ({
  infoShown: document.getElementById('infopanel')?.classList.contains('show'),
  name: document.getElementById('info-name')?.textContent,
}));
await page.screenshot({ path: 'verify2_sun.png' });

// 4. Keyboard pan: focus should move when holding arrows; check via __dbg.focus if exposed
const f0 = await page.evaluate(() => window.__dbg ? { fx: window.__dbg.focus.x, fz: window.__dbg.focus.z } : null);
await page.keyboard.down('ArrowUp'); await page.waitForTimeout(500); await page.keyboard.up('ArrowUp');
await page.waitForTimeout(200);
const f1 = await page.evaluate(() => window.__dbg ? { fx: window.__dbg.focus.x, fz: window.__dbg.focus.z } : null);

// 5. Esc unfollows
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
const escState = await page.evaluate(() => ({
  infoShown: document.getElementById('infopanel')?.classList.contains('show'),
}));

console.log(JSON.stringify({ renderOk, loadingGone, errors, before, afterIn, sunState, f0, f1, escState }, null, 2));
await browser.close();