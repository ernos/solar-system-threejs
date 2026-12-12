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
await page.waitForFunction(() => !document.getElementById('loading') || document.getElementById('loading').classList.contains('gone'), null, { timeout: 20000 });

// Wait for scene to be running (renderer created)
const dbg = await page.evaluate(() => !!window.__dbg);
console.log('debug handle:', dbg);

await page.screenshot({ path: 'final_initial.png' });

// Click Earth via dropdown and check the info panel name
await page.evaluate(() => { const s = document.getElementById('targetSel'); s.value = 'earth'; s.dispatchEvent(new Event('change')); });
await page.waitForTimeout(1200);
const earthInfo = await page.evaluate(() => ({
  visible: getComputedStyle(document.getElementById('infopanel')).opacity,
  name: document.getElementById('info-name').textContent,
  type: document.getElementById('info-type').textContent,
}));
console.log('earth info:', JSON.stringify(earthInfo));
await page.screenshot({ path: 'final_earth.png' });

// Click Jupiter by picking its screen position through pick() if available, else fallback to dropdown
const jup = await page.evaluate(() => {
  const d = window.__dbg;
  return d && d.planets ? Object.keys(d.planets).map(k => k) : null;
});
console.log('planets keys:', JSON.stringify(jup));

await page.evaluate(() => { const s = document.getElementById('targetSel'); s.value = 'jupiter'; s.dispatchEvent(new Event('change')); });
await page.waitForTimeout(1200);
const jupInfo = await page.evaluate(() => ({
  name: document.getElementById('info-name').textContent,
}));
console.log('jupiter info:', JSON.stringify(jupInfo));
await page.screenshot({ path: 'final_jupiter.png' });

// Unfocus and back to free view
await page.keyboard.press('Escape');
await page.waitForTimeout(500);
const unfocused = await page.evaluate(() => document.getElementById('info').style.opacity === '0' || document.getElementById('info').classList.contains('hidden'));
console.log('unfocused after Esc:', unfocused);

// Wheel zoom still works
const r1 = await page.evaluate(() => window.__dbg.cam.radius);
await page.mouse.move(640, 380);
for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -120);
const r2 = await page.evaluate(() => window.__dbg.cam.radius);
console.log('radius after zoom-in:', r1, '->', r2);

console.log('page errors:', errors.length ? errors : 'none');
await browser.close();