import { chromium } from 'playwright-core';
const EXE = 'C:/Users/Administrator/AppData/Local/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-win64/chrome-headless-shell.exe';

const browser = await chromium.launch({ executablePath: EXE, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));

await page.goto('file:///C:/Users/Administrator/Desktop/solarsystem/index.html');
await page.waitForTimeout(2500);

// Zoom wide so the whole system is visible, then project Jupiter to screen coords and click it.
await page.evaluate(() => { window.__dbg.cam.radius = 430; });
await page.waitForTimeout(500);

const proj = await page.evaluate(() => {
  const d = window.__dbg;
  const grp = d.planets[4].group;            // Earth (index 4)
  const worldPos = new (d.camera.position.constructor)(); // Vector3 ctor via camera position instance
  grp.getWorldPosition(worldPos);
  worldPos.project(d.camera);                  // NDC -> screen px
  return { x: (worldPos.x * 0.5 + 0.5) * d.renderer.domElement.clientWidth, y: (-worldPos.y * 0.5 + 0.5) * d.renderer.domElement.clientHeight };
});

await page.mouse.click(Math.round(proj.x), Math.round(proj.y));   // real click on Earth
await page.waitForTimeout(1600);                                   // focus converges

const followState = await page.evaluate(() => ({
  followIdx: window.__dbg.followIdx,
  infoShown: document.getElementById('infopanel')?.classList.contains('show'),
  name: document.getElementById('info-name')?.textContent,
  label: document.getElementById('focus-label')?.textContent,
}));

// Drag to orbit the camera (should NOT unfollow)
await page.mouse.move(640, 300); await page.mouse.down(); await page.mouse.move(780, 360); await page.mouse.up();
await page.waitForTimeout(150);
const thetaAfterDrag = await page.evaluate(() => window.__dbg.cam.theta);

// Empty-space click should leave the follow intact (pick finds nothing)
await page.mouse.click(20, 20);
await page.waitForTimeout(300);
const afterEmptyClick = await page.evaluate(() => ({ followIdx: window.__dbg.followIdx }));

// Re-confirm the info panel name is populated while still followed (no race)
await page.waitForTimeout(400);
const settled = await page.evaluate(() => ({
  name: document.getElementById('info-name')?.textContent,
  type: document.getElementById('info-type')?.textContent,
  rows: Array.from(document.querySelectorAll('.info-row')).length,
}));

await page.screenshot({ path: 'verify3_earth.png' });
console.log(JSON.stringify({ proj, errors, followState, thetaAfterDrag, afterEmptyClick, settled }, null, 2));
await browser.close();