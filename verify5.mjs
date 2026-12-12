import { chromium } from 'playwright-core';
import fs from 'node:fs';

const base = 'C:\\Users\\Administrator\\AppData\\Local\\ms-playwright';
const exe = fs.readdirSync(base)
  .map(f => [f + '\\chromium-headless-shell-win64\\chromium-headless-shell.exe', f + '\\chromium-win64\\chrome.exe'])
  .map(p => base + '\\' + p[0])
  .find(p => fs.existsSync(p));

const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto('file:///c:/Users/Administrator/Desktop/solarsystem/index.html');
await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 20000 });

// Dropdown follow Earth
await page.evaluate(() => { const s = document.getElementById('targetSel'); s.value = '2'; s.dispatchEvent(new Event('change')); });
await page.waitForTimeout(1500);
let r = await page.evaluate(() => ({
  name: document.getElementById('info-name').textContent,
  type: document.getElementById('info-type').textContent,
  shown: document.getElementById('infopanel').classList.contains('show'),
  label: document.getElementById('focus-label').textContent,
}));
console.log('earth:', JSON.stringify(r));
await page.screenshot({ path: 'final_earth.png' });

// Jupiter via dropdown
await page.evaluate(() => { const s = document.getElementById('targetSel'); s.value = '4'; s.dispatchEvent(new Event('change')); });
await page.waitForTimeout(1200);
r = await page.evaluate(() => ({
  name: document.getElementById('info-name').textContent,
}));
console.log('jupiter:', JSON.stringify(r));
await page.screenshot({ path: 'final_jupiter.png' });

// Sun via dropdown (-2)
await page.evaluate(() => { const s = document.getElementById('targetSel'); s.value = '-2'; s.dispatchEvent(new Event('change')); });
await page.waitForTimeout(1000);
r = await page.evaluate(() => ({ name: document.getElementById('info-name').textContent }));
console.log('sun:', JSON.stringify(r));

// Esc frees
await page.keyboard.press('Escape');
await page.waitForTimeout(400);
r = await page.evaluate(() => ({ shown: document.getElementById('infopanel').classList.contains('show'), sel: document.getElementById('targetSel').value }));
console.log('esc:', JSON.stringify(r));

// Canvas click on a planet: project Saturn's spin mesh to screen and click
const clickRes = await page.evaluate(() => {
  const d = window.__dbg;
  const i = d.planets.findIndex(p => p.d.key === 'saturn');
  if (i < 0) return null;
  const v = new (d.camera.position.constructor)();
  d.planets[i].group.getWorldPosition(v);
  v.project(d.camera);
  return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, z: v.z };
});
console.log('saturn proj:', JSON.stringify(clickRes));
if (clickRes && clickRes.z < 1) {
  await page.mouse.click(Math.round(clickRes.x), Math.round(clickRes.y));
  await page.waitForTimeout(1200);
  const r2 = await page.evaluate(() => ({ name: document.getElementById('info-name').textContent, sel: document.getElementById('targetSel').value }));
  console.log('click-saturn:', JSON.stringify(r2));
}

// Zoom still works in follow mode (min radius clamp)
const rad1 = await page.evaluate(() => window.__dbg.cam.radius);
await page.mouse.move(640, 380);
for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 120);
console.log('radius out:', rad1, '->', await page.evaluate(() => window.__dbg.cam.radius));

console.log('page errors:', errors.length ? errors : 'none');
await browser.close();