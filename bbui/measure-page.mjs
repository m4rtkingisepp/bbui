// Prints the sizes of a built page, to compare with the Figma spec (read-spec.js).
// Usage: node measure-page.mjs <url> [width] [--dark]
// Lists every element tagged data-figma="<layer name>", then every button and badge. Light is
// forced unless --dark. Needs puppeteer-core in the project (npm i -D puppeteer-core) and Chrome.
import { createRequire } from 'node:module';
const url = process.argv[2], width = /^\d+$/.test(process.argv[3] || '') ? +process.argv[3] : 1440, dark = process.argv.includes('--dark');
if (!url) { console.error('usage: node measure-page.mjs <url> [width] [--dark]'); process.exit(1); }
const puppeteer = createRequire(process.cwd() + '/package.json')('puppeteer-core');
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage(); await page.setViewport({ width, height: 900 });
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }]);
await page.goto(url, { waitUntil: 'networkidle0' });
await page.evaluate(d => { document.documentElement.classList.toggle('dark', d); document.documentElement.classList.toggle('light', !d); }, dark);
const out = await page.evaluate(() => { const r = n => Math.round(n * 100) / 100; const size = e => { const b = e.getBoundingClientRect(); return r(b.width) + ' x ' + r(b.height) + '  at ' + r(b.x) + ', ' + r(b.y + scrollY); };
  const rows = [['page', innerWidth + ' x ' + document.documentElement.scrollHeight]];
  for (const e of document.querySelectorAll('[data-figma]')) rows.push([e.getAttribute('data-figma'), size(e)]);
  const count = {}; for (const e of document.querySelectorAll('[data-slot=button],[data-slot=badge]')) { const b = e.getBoundingClientRect(); const k = e.dataset.slot + ' ' + (e.dataset.variant || '') + ' ' + (e.dataset.size || '') + '  height ' + r(b.height); count[k] = (count[k] || 0) + 1; }
  for (const [k, n] of Object.entries(count)) rows.push([k, 'x' + n]); return rows; });
const w = Math.max(...out.map(x => x[0].length)); for (const [a, b] of out) console.log(a.padEnd(w + 2) + b);
await browser.close();
