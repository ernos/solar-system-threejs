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

await page.evaluate(() => { const s = document.getElementById('targetSel'); s.value = '2'; s.dispatchEvent(new Event('change')); });
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(1000);
  const s = await page.evaluate(() => {
    const d = window.__dbg;
    const p = d.planets[2]; // earth
    const focus = new (d.camera.position.constructor)();
    p.group.getWorldPosition(focus);
    const camDir = new (d.camera.position.constructor)(0,0,-1).applyQuaternion(d.camera.quaternion);
    return {
      idx: d.followIdx, radius: d.cam.radius.toFixed(2), theta: d.cam.theta.toFixed(3), phi: d.cam.phi.toFixed(3),
      focus: [d.focus.x.toFixed(1), d.focus.y.toFixed(1), d.focus.z.toFixed(1)],
      earthPos: [focus.x.toFixed(1), focus.y.toFixed(1), focus.z.toFixed(1)],
      camPos: [d.camera.position.x.toFixed(1), d.camera.position.y.toFixed(1), d.camera.position.z.toFixed(1)],
      distToEarth: d.camera.position.distanceTo(focus).toFixed(1),
      dirDot: (camDir.dot(d.camera.position.clone().sub(focus))).toFixed(2)
    };
  });
  console.log(JSON.stringify(s));
}
await browser.close();