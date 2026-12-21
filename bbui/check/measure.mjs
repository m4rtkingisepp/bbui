// Measures the specimen page with headless Chrome (puppeteer-core from the work project).
// Usage: node measure.mjs <work dir> [port] [--app <project dir>] [--path /route] [--custom <file>] [--only-custom]
//        → <work dir>/code.json. --app is the project that serves the page and has puppeteer-core
//        (default <work dir>/app); --path is the specimen route (default /preset-check).
// One entry per check and mode: sizes, insets, radius, font, colours, opacity and focus ring.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { loadChecks, flag } from './load-checks.mjs';
const work = process.argv[2], port = /^\d+$/.test(process.argv[3] || '') ? process.argv[3] : 3230;
const route = flag(process.argv, '--path', '/preset-check');
const require = createRequire(flag(process.argv, '--app', work + '/app') + '/package.json');
const puppeteer = require('puppeteer-core');
const { checks } = loadChecks(process.argv);
const groups = [...new Set(checks.map(c => c.group || 'base'))];
const inPage = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = str => { if (!str) return null; ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = str; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], Math.round(d[3] / 2.55) / 100]; };
  const px = v => Math.round(parseFloat(v) * 100) / 100 || 0;
  window.__measure = (sel, pick) => { const e = pick ? (document.querySelector(sel)?.querySelector(pick) || document.querySelector(pick)) : document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    let op = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity);
    const ring = c.boxShadow.match(/((?:rgba?|oklch|lab|color)\([^)]*\)[^,]*?) 0px 0px 0px 3px/);
    return { w: Math.round(r.width * 100) / 100, h: Math.round(r.height * 100) / 100, pad: [px(c.paddingTop), px(c.paddingRight), px(c.paddingBottom), px(c.paddingLeft)],
      border: [px(c.borderTopWidth), px(c.borderRightWidth), px(c.borderBottomWidth), px(c.borderLeftWidth)], radius: px(c.borderTopLeftRadius), gap: px(c.columnGap) || px(c.rowGap),
      fontSize: px(c.fontSize), fontWeight: +c.fontWeight || c.fontWeight, bg: rgba(c.backgroundColor), text: rgba(c.color), stroke: px(c.borderTopWidth) ? rgba(c.borderTopColor) : null,
      opacity: Math.round(op * 100) / 100, ring: ring ? rgba(ring[1].trim()) : null }; };
};
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--disable-gpu'] });
const out = [];
for (const mode of ['light', 'dark']) for (const g of groups) {
  const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 3600 });
  await page.goto(`http://localhost:${port}${route}?s=${g}&mode=${mode}`, { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 1200));
  if (await page.$('[data-rightclick]')) { await page.click('[data-rightclick]', { button: 'right' }); await new Promise(r => setTimeout(r, 400)); }
  await page.evaluate(inPage); const cdp = await page.createCDPSession(); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  for (const c of checks.filter(c => (c.group || 'base') === g)) {
    const el = c.el || c.id; let sel = `[data-check~="${el}"]`, pick = null;
    if (!(await page.$(sel))) { const w = await page.evaluateHandle(id => [...document.querySelectorAll('[data-check-sel]')].find(n => n.getAttribute('data-check-sel').split('|')[0].split(' ').includes(id)) || null, el).then(h => h.asElement()); if (w) { const attr = await w.evaluate(n => n.getAttribute('data-check-sel')); sel = `[data-check-sel="${attr}"]`; pick = attr.split('|')[1]; } else { out.push({ id: c.id, mode, missing: true }); continue; } }
    let nodeId = null;
    if (c.state === 'hover' || c.state === 'focus') { const { root } = await cdp.send('DOM.getDocument', { depth: 0 }); ({ nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: pick ? sel + ' ' + pick : sel }));
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: c.state === 'hover' ? ['hover'] : ['focus', 'focus-visible'] }); await new Promise(r => setTimeout(r, 60)); }
    const m = await page.evaluate((s, p) => window.__measure(s, p), sel, pick);
    if (nodeId) await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
    out.push(m ? { id: c.id, mode, ...m } : { id: c.id, mode, missing: true });
  }
  await page.close();
}
await browser.close();
writeFileSync(work + '/code.json', JSON.stringify(out));
console.log('measured', out.length, 'entries,', out.filter(x => x.missing).length, 'missing →', work + '/code.json');
