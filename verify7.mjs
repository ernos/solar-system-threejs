import { chromium } from 'playwright-core';
import fs from 'node:fs';

const base = 'C:\\Users\\Administrator\\AppData\\Local\\ms-playwright';
const exe = fs.readdirSync(base)
  .map(f => [f + '\\chromium-headless-shell-win64\\chromium-headless-shell.exe', f + '\\chromium-win64\\chrome.exe'])
  .map(p => base + '\\' + p[0])
  .find(p => fs.existsSync(p));

const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
page.on('pageerror', e => console.log('PAGEERROR', String(e)));
await page.goto('file:///c:/Users/Administrator/Desktop/solarsystem/index.html');
await page.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 20000 });

// Start from free view; capture Saturn orbit position + screen pos
const dump = async (tag) => await page.evaluate((t) => {
  const d = window.__dbg;
  const rows = [];
  for (let i = 0; i < d.planets.length; i++) {
    const p = d.planets[i];
    const v = new (d.camera.position.constructor)(0,0,0);
    p.group.getWorldPosition(v);
    v.project(d.camera);
    rows.push({
      key: p.d.key,
      ang: +(p.pivot.rotation.y % (2*Math.PI)).toFixed(2),
      pos: [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)],
      screen: [Math.round((v.x*0.5+0.5)*innerWidth), Math.round((-v.y*0.5+0.5)*innerHeight)]
    });
  }
  return { tag: t, camPos: [+d.camera.position.x.toFixed(1), +d.camera.position.y.toFixed(1), +d.camera.position.z.toFixed(1)], focus: [+d.focus.x.toFixed(1), +d.focus.y.toFixed(1), +d.focus.z.toFixed(1)], radius: +d.cam.radius.toFixed(1), followIdx: d.followIdx, planets: rows };
}, tag);

console.log(JSON.stringify(await dump('initial')));
await page.screenshot({ path: 'diag_initial.png' });

// Follow Saturn via dropdown, wait, dump again
await page.evaluate(() => { const s = document.getElementById('targetSel'); s.value = '5'; s.dispatchEvent(new Event('change')); });
await page.waitForTimeout(2500);
console.log(JSON.stringify(await dump('follow-saturn')));
await page.screenshot({ path: 'diag_follow.png' });

// Click the canvas at Saturn's last projected screen position and dump again
const sp = await page.evaluate(() => {
  const d = window.__dbg;
  const p = d.planets[5];
  const v = new (d.camera.position.constructor)(0,0,0);
  p.group.getWorldPosition(v);
  v.project(d.camera);
  return { x: Math.round((v.x*0.5+0.5)*innerWidth), y: Math.round((-v.y*0.5+0.5)*innerHeight), z: +v.z.toFixed(3) };
});
console.log('saturn screen:', JSON.stringify(sp));
if (sp.x >= 0 && sp.x < 1280 && sp.y >= 0 && sp.y < 760) {
  await page.mouse.click(sp.x, sp.y);
  await page.waitForTimeout(1500);
  console.log(JSON.stringify(await dump('after-click')));
  const info = await page.evaluate(() => ({ name: document.getElementById('info-name').textContent, sel: document.getElementById('targetSel').value }));
  console.log('info after click:', JSON.stringify(info));
} else {
  // Off screen — try following and picking whatever IS visible instead
  console.log('Saturn off-screen, clicking center-left empty area');
}

// Wheel zoom sanity
const r1 = await page.evaluate(() => window.__dbg.cam.radius);
await page.mouse.move(640, 380);
for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -120);
console.log('zoom-in radius:', r1, '->', await page.evaluate(() => window.__dbg.cam.radius));

await browser.close();