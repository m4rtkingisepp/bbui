// Shared by measure.mjs and compare.mjs: BBUI's checks, plus a project's own from --custom.
// --custom <bbui-components.json>: an entry's `measure` rows are added (or replace the stock check
//   with the same id, so the project's code is compared with the project's Figma component), and
//   ids in its `checks` list are reported as CUSTOM instead of failing.
// --only-custom: keep just the project's `measure` rows.
import { readFileSync } from 'node:fs';
export function loadChecks(argv) {
  let checks = JSON.parse(readFileSync(new URL('checks.json', import.meta.url)));
  const muted = {}; const i = argv.indexOf('--custom');
  if (i > 0) for (const [name, e] of Object.entries(JSON.parse(readFileSync(argv[i + 1])).components || {})) {
    for (const id of e.checks || []) muted[id] = `${e.state} ${name}: ${e.why || ''}`;
    for (const m of e.measure || []) { const row = { ...m, custom: `${e.state} ${name}` }; const at = checks.findIndex(c => c.id === m.id); if (at >= 0) checks[at] = row; else checks.push(row); delete muted[m.id]; }
  }
  if (argv.includes('--only-custom')) checks = checks.filter(c => c.custom);
  return { checks, muted };
}
export const flag = (argv, name, fallback) => { const i = argv.indexOf(name); return i > 0 ? argv[i + 1] : fallback; };
