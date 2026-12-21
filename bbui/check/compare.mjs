// Compares code.json (run.sh) with figma.json (figma-measure.js) using checks.json.
// Usage: node compare.mjs <work dir> [--diff] [--custom <bbui-components.json>] [--only-custom]
//        prints the table (--diff: only what is off), exits 1 if anything is off. See load-checks.mjs
//        for what --custom adds. The same flags work with --figma-script.
//        node compare.mjs --figma-script        prints figma-measure.js with the checks filled in
import { readFileSync } from 'node:fs';
import { loadChecks } from './load-checks.mjs';
const here = new URL('./', import.meta.url);
const { checks, muted: custom } = loadChecks(process.argv);
if (process.argv.includes('--figma-script')) { console.log(readFileSync(new URL('figma-measure.js', here), 'utf8').replace('const CHECKS = __CHECKS__;', 'const CHECKS = ' + JSON.stringify(checks.map(c => c.figmaId ? { id: c.id, figmaId: c.figmaId, figma: [null, null, null, ...(c.path || [])] } : { id: c.id, figma: c.figma })) + ';')); process.exit(0); }
const dir = process.argv[2];
const code = {}; for (const x of JSON.parse(readFileSync(dir + '/code.json'))) (code[x.id] ||= {})[x.mode || 'light'] = x;
const fig = Object.fromEntries(JSON.parse(readFileSync(dir + '/figma.json')).map(x => [x.id, x]));
// Small inconsistencies are acceptable; 1 px accuracy is not the goal.
const TOL = 2; const r = n => Math.round(n * 10) / 10; let bad = 0; const rows = [];
const inset = (m, i) => m.pad[i] + m.border[i];
const show = c => c ? `rgb(${c[0]} ${c[1]} ${c[2]}${c[3] < 1 ? ' / ' + c[3] : ''})` : 'none';
const clear = c => !c || c[3] <= 0.02;
// Colours are compared as they look on the page: within 6 of 255 per channel when solid, looser when faint.
const sameColor = (x, y) => { if (clear(x) && clear(y)) return true; if (clear(x) || clear(y)) return false; const t = Math.min(x[3], y[3]) < 0.5 ? 16 : 6; return Math.abs(x[3] - y[3]) <= 0.05 && [0, 1, 2].every(i => Math.abs(x[i] - y[i]) <= t); };
for (const c of checks) { const a = code[c.id]?.light, b = fig[c.id]; if (!a || a.missing) { rows.push([c.id, 'NOT MEASURED in code', '', '']); bad++; continue; } if (!b || b.error) { rows.push([c.id, 'NOT MEASURED in Figma: ' + (b?.error || ''), '', '']); bad++; continue; }
  const diffs = []; const cmp = (label, x, y, tol = TOL) => { if (x == null || y == null) return; if (Math.abs(x - y) > tol) diffs.push(`${label} code ${r(x)} / Figma ${r(y)}`); };
  for (const k of c.compare) { if (k === 'h') cmp('height', a.h, b.h); else if (k === 'w') cmp('width', a.w, b.w, 3); else if (k === 'radius') cmp('radius', Math.min(a.radius, a.h / 2), Math.min(b.radius, b.h / 2));
    else if (k === 'gap') cmp('gap', a.gap, b.gap); else if (k === 'font') { cmp('font size', a.fontSize, b.fontSize, 0.1); if (b.fontWeight != null && a.fontWeight !== b.fontWeight) diffs.push(`font weight code ${a.fontWeight} / Figma ${b.fontWeight}`); }
    else if (k === 'inset') ['top', 'right', 'bottom', 'left'].forEach((s, i) => cmp('inset ' + s, inset(a, i), inset(b, i))); else if (k === 'insetLeft') cmp('inset left', inset(a, 3), inset(b, 3)); else if (k === 'insetX') [1, 3].forEach(i => cmp('inset ' + ['top', 'right', 'bottom', 'left'][i], inset(a, i), inset(b, i))); else if (k === 'insetTop') cmp('inset top', inset(a, 0), inset(b, 0));
    else if (k === 'opacity') cmp('opacity', a.opacity, b.opacity, 0.05);
    else if (k === 'colors' || k === 'ring') for (const [mode, m] of [['light', 'l'], ['dark', 'd']]) { const ca = code[c.id]?.[mode]; if (!ca || ca.missing) { diffs.push(mode + ' not measured'); continue; }
        const parts = k === 'ring' ? [['ring', ca.ring, b.ring?.[m]]] : [c.bg === false ? null : ['fill', ca.bg, b.bg?.[m]], c.textFrom === 'none' || !b.text ? null : ['text', ca.text, b.text[m]], c.border === false ? null : ['border', ca.stroke, b.stroke?.[m]]].filter(Boolean);
        for (const [label, x, y] of parts) if (label === 'ring' ? (clear(x) !== clear(y)) : !sameColor(x, y)) diffs.push(`${mode} ${label} code ${show(x)} / Figma ${show(y)}`); } }
  const status = diffs.length ? (c.override ? 'OVERRIDE' : custom[c.id] ? 'CUSTOM' : 'DIFF') : 'ok'; if (status === 'DIFF') bad++; rows.push([c.id, status, diffs.join('; '), c.override || custom[c.id] || c.note || '', c.custom || '']); }
const w0 = Math.max(...rows.map(x => x[0].length)); const only = process.argv.includes('--diff');
for (const x of rows) if (!only || x[1] !== 'ok') console.log(x[0].padEnd(w0), x[1].padEnd(9), x[2], x[3] && x[1] !== 'ok' ? '(' + x[3] + ')' : '', x[4] ? '[measured against the project\'s Figma component: ' + x[4] + ']' : '');
console.log(`\n${rows.filter(x => x[1] === 'ok').length} ok, ${rows.filter(x => x[1] === 'OVERRIDE').length} override, ${rows.filter(x => x[1] === 'CUSTOM').length} custom, ${bad} to look at, of ${rows.length}`); process.exit(bad ? 1 : 0);
