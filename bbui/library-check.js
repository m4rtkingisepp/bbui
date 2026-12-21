// BBUI library check: has this Figma library been changed since it was released?
//
// Paste into use_figma (the Figma MCP tool) for the project's own library copy. Read-only in
// 'check' mode. Figma is the source of truth: run this before building, for the components the
// design uses, so a component the team changed is built from Figma and not installed as stock.
//
// The baseline is a page named `.bbui-baseline` inside the library file itself. It is written at
// release ('write' mode, BBUI maintainers only) and travels with every duplicate, so a copy is
// always compared against exactly the version it was copied from.
//
// MODE  'check'  compare the file with its baseline and report what changed
//       'write'  (re)write the baseline from the file as it is now
// ONLY  component page names to look at, e.g. ['Badge', 'Stepper']; [] means every page
// ALIAS test only: compare a set under another baseline name, e.g. {'.copy/Badge': 'Badge'}
const MODE = 'check';
const ONLY = [];
const ALIAS = {};
const RELEASE = '';            // 'write' mode: the BBUI version being released, e.g. '2.0.0'
const SELF_BASE = '';          // test only: use this page as it is now as the baseline

const BASE_PAGE = '.bbui-baseline';
const SKIP = new Set(['Cover', 'Index', 'Docs', 'Changelog', 'Icons', 'Assets', '---', BASE_PAGE]);
const NOT_RELEASED = /^Blind test/;   // 'write' mode leaves these pages out of the baseline

// ---- fingerprint ----------------------------------------------------------------------------
const hash = s => {            // two 32-bit FNV-1a passes, 11 base-36 characters
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b) + i;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
};
const r = n => (typeof n === 'number' ? Math.round(n * 10) / 10 : n);
const varName = new Map();
const vname = async id => {
  if (!varName.has(id)) { const v = await figma.variables.getVariableByIdAsync(id); varName.set(id, v ? v.name : id); }
  return varName.get(id);
};
const styleName = new Map();
const sname = async id => {
  if (!id || typeof id !== 'string') return '';
  if (!styleName.has(id)) { const s = await figma.getStyleByIdAsync(id); styleName.set(id, s ? s.name : '?'); }
  return styleName.get(id);
};
const paints = async list => {
  if (!Array.isArray(list)) return 'mixed';
  const out = [];
  for (const p of list) {
    if (p.visible === false) continue;
    const bound = p.boundVariables && p.boundVariables.color;
    const col = bound ? await vname(bound.id)
      : p.type === 'SOLID' ? [p.color.r, p.color.g, p.color.b].map(c => Math.round(c * 255)).join('.') : p.type;
    out.push(col + (p.opacity != null && p.opacity < 1 ? '@' + r(p.opacity) : ''));
  }
  return out.join('+');
};
const num = async (n, key) => {  // a bound variable's name, or the number
  const b = n.boundVariables && n.boundVariables[key];
  return b && b.id ? await vname(b.id) : r(n[key]);
};

async function print(n, depth) {
  if (n.visible === false) return 'hidden:' + n.name;
  const p = [n.type, n.name];
  if (n.type === 'INSTANCE') {
    const mc = await n.getMainComponentAsync();
    const owner = mc && mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name + '/' + mc.name : mc ? mc.name : '?';
    const props = Object.entries(n.componentProperties || {})
      .filter(([, v]) => v.type !== 'INSTANCE_SWAP')
      .map(([k, v]) => k.split('#')[0] + '=' + v.value).sort().join(',');
    p.push(owner, props, n.layoutSizingHorizontal, n.layoutSizingVertical);
    if (n.layoutSizingHorizontal === 'FIXED') p.push('w' + r(n.width));
    if (n.layoutSizingVertical === 'FIXED') p.push('h' + r(n.height));
    return p.join('|');       // an instance is its component's business, not this one's
  }
  if ('layoutMode' in n) {
    p.push(n.layoutMode, n.layoutSizingHorizontal, n.layoutSizingVertical, n.layoutPositioning);
    if (n.layoutMode !== 'NONE') {
      p.push(n.primaryAxisAlignItems, n.counterAxisAlignItems, n.layoutWrap,
        await num(n, 'itemSpacing'), await num(n, 'paddingTop'), await num(n, 'paddingRight'),
        await num(n, 'paddingBottom'), await num(n, 'paddingLeft'));
    }
    p.push(n.clipsContent ? 'clip' : '');
  }
  if (depth === 0 || n.layoutSizingHorizontal === 'FIXED' || !('layoutSizingHorizontal' in n)) p.push('w' + r(n.width));
  if (depth === 0 || n.layoutSizingVertical === 'FIXED' || !('layoutSizingVertical' in n)) p.push('h' + r(n.height));
  if ('cornerRadius' in n) p.push('r' + (typeof n.cornerRadius === 'number' ? await num(n, 'topLeftRadius') : [n.topLeftRadius, n.topRightRadius, n.bottomRightRadius, n.bottomLeftRadius].map(r).join('.')));
  if ('opacity' in n && n.opacity < 1) p.push('o' + r(n.opacity));
  if ('fills' in n) p.push('f:' + await paints(n.fills));
  if ('strokes' in n && Array.isArray(n.strokes) && n.strokes.length) {
    p.push('s:' + await paints(n.strokes), typeof n.strokeWeight === 'number' ? r(n.strokeWeight) : 'mixed', n.strokeAlign,
      (n.dashPattern || []).join('.'));
  }
  if ('effectStyleId' in n && n.effectStyleId) p.push('e:' + await sname(n.effectStyleId));
  else if ('effects' in n && n.effects.length) p.push('e:' + n.effects.filter(e => e.visible !== false).map(e => e.type + r(e.radius)).join('+'));
  if (n.type === 'TEXT') {
    p.push('t:' + await sname(n.textStyleId), n.textAlignHorizontal, n.textAutoResize,
      n.componentPropertyReferences && n.componentPropertyReferences.characters ? '{prop}' : n.characters);
  }
  let s = p.join('|');
  if ('children' in n) for (const c of n.children) s += '\n' + '  '.repeat(depth + 1) + await print(c, depth + 1);
  return s;
}

// what the component offers: its variant properties and their values, and its other properties
const offer = set => {
  const defs = set.componentPropertyDefinitions, out = {};
  for (const [k, d] of Object.entries(defs)) {
    const name = k.split('#')[0];
    out[name] = d.type === 'VARIANT' ? d.variantOptions.slice() : d.type.toLowerCase();
  }
  return out;
};

async function fingerprint(node) {
  if (node.type === 'COMPONENT_SET') {
    const variants = {};
    for (const v of node.children) if (v.type === 'COMPONENT') variants[v.name] = hash(await print(v, 0));
    return { props: offer(node), variants };
  }
  return { props: offer(node), variants: { '': hash(await print(node, 0)) } };
}

// ---- pages ----------------------------------------------------------------------------------
const want = new Set(ONLY.map(s => s.trim()));
const pages = figma.root.children.filter(p => {
  const n = p.name.trim();
  return !SKIP.has(n) && (!want.size || want.has(n)) && !(MODE === 'write' && NOT_RELEASED.test(n));
});
const now = {};                 // page name -> { set name -> fingerprint }
for (const p of pages) {
  await p.loadAsync();
  const nodes = p.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] })
    .filter(n => n.type === 'COMPONENT_SET' || n.parent.type !== 'COMPONENT_SET');
  if (!nodes.length) continue;
  const sets = {};
  for (const n of nodes) sets[n.name] = await fingerprint(n);
  now[p.name.trim()] = sets;
}

let basePage = figma.root.children.find(p => p.name === BASE_PAGE);

// ---- write ----------------------------------------------------------------------------------
if (MODE === 'write') {
  await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
  if (!basePage) { basePage = figma.createPage(); basePage.name = BASE_PAGE; }
  await basePage.loadAsync();
  const stamp = new Date().toISOString().slice(0, 10);
  let y = 0, sets = 0, variants = 0;
  const put = (name, text) => {
    let t = basePage.children.find(c => c.type === 'TEXT' && c.name === name);
    if (!t) { t = figma.createText(); basePage.appendChild(t); t.name = name; }
    t.fontName = { family: 'Inter', style: 'Regular' }; t.fontSize = 4;
    t.textAutoResize = 'HEIGHT'; t.resize(2000, 20); t.characters = text; t.x = 0; t.y = y; t.locked = true;
    y += Math.min(t.height, 400) + 40;
  };
  put('README', 'BBUI baseline. Written at release; read by the BBUI library check to tell what a team changed in its copy. Do not edit or delete. Release ' + RELEASE + ', ' + stamp + '.');
  for (const [page, s] of Object.entries(now)) {
    put(page, JSON.stringify(s));
    sets += Object.keys(s).length;
    for (const f of Object.values(s)) variants += Object.keys(f.variants).length;
  }
  if (!want.size) for (const t of basePage.children.slice()) if (t.name !== 'README' && !now[t.name]) t.remove();
  return { wrote: BASE_PAGE, pageId: basePage.id, pages: Object.keys(now).length, sets, variants };
}

// ---- check ----------------------------------------------------------------------------------
if (!basePage && !SELF_BASE) return { error: 'No `' + BASE_PAGE + '` page in this file. It is not a BBUI library copy made from a release, or the page was deleted. Without it the check cannot tell what changed; treat every component as possibly changed and read each from Figma.' };
if (basePage) await basePage.loadAsync();
const base = {}, baseBySet = {};
let release = '';
if (SELF_BASE) { base[SELF_BASE] = now[SELF_BASE]; Object.assign(baseBySet, now[SELF_BASE]); }
else for (const t of basePage.children) {
  if (t.type !== 'TEXT') continue;
  if (t.name === 'README') { release = (t.characters.match(/Release ([^,\s]+)/) || [])[1] || ''; continue; }
  try { base[t.name] = JSON.parse(t.characters); } catch (e) { base[t.name] = null; }
  for (const k of Object.keys(base[t.name] || {})) baseBySet[k] = base[t.name][k];
}

// which property values the changed variants have in common, e.g. "size=lg" or "state=hover"
const common = names => {
  if (!names.length || names[0] === '') return '';
  const count = {};
  for (const n of names) for (const part of n.split(', ')) count[part] = (count[part] || 0) + 1;
  const all = Object.entries(count).filter(([, c]) => c === names.length).map(([k]) => k);
  return all.length ? ' (all with ' + all.join(', ') + ')' : '';
};
const list = (a, max = 6) => a.slice(0, max).join(' · ') + (a.length > max ? ' · +' + (a.length - max) + ' more' : '');

const changed = [], same = [];
for (const [page, sets] of Object.entries(now)) {
  for (const [rawName, f] of Object.entries(sets)) {
    const name = ALIAS[rawName] || rawName;
    const b = ALIAS[rawName] ? baseBySet[name] : (base[page] && base[page][name]) || baseBySet[name];
    if (!b) { changed.push({ page, component: rawName, state: 'custom', what: ['New component: not in the released library.'] }); continue; }
    const what = []; let touched = false;
    for (const [k, v] of Object.entries(f.props)) {
      const was = b.props[k];
      if (was === undefined) what.push('New property `' + k + '`' + (Array.isArray(v) ? ': ' + v.join(', ') : ' (' + v + ')'));
      else if (Array.isArray(v) && Array.isArray(was)) {
        const add = v.filter(x => !was.includes(x)), gone = was.filter(x => !v.includes(x));
        if (add.length) what.push('New `' + k + '` options: ' + add.join(', '));
        if (gone.length) { what.push('Removed `' + k + '` options: ' + gone.join(', ')); touched = true; }
      } else if (String(v) !== String(was)) { what.push('Property `' + k + '` changed type'); touched = true; }
    }
    for (const k of Object.keys(b.props)) if (f.props[k] === undefined) { what.push('Removed property `' + k + '`'); touched = true; }
    const added = [], edited = [], removed = [];
    for (const [v, h] of Object.entries(f.variants)) { if (!(v in b.variants)) added.push(v); else if (b.variants[v] !== h) edited.push(v); }
    for (const v of Object.keys(b.variants)) if (!(v in f.variants)) removed.push(v);
    if (added.length) what.push(added.length + ' new variant' + (added.length > 1 ? 's' : '') + common(added) + (added.length <= 6 ? ': ' + list(added) : ''));
    if (edited.length) { what.push(edited.length + ' of ' + Object.keys(b.variants).length + ' released variants changed' + common(edited) + (edited[0] === '' ? '' : ': ' + list(edited))); touched = true; }
    if (removed.length) { what.push(removed.length + ' released variant' + (removed.length > 1 ? 's' : '') + ' removed' + common(removed)); touched = true; }
    if (!what.length) { same.push(rawName); continue; }
    // only new options under new names = extended; anything released was altered = custom
    changed.push({ page, component: rawName, state: touched ? 'custom' : 'extended', what });
  }
}
const missing = [];
if (!want.size) for (const [page, sets] of Object.entries(base)) for (const k of Object.keys(sets || {})) {
  if (!(now[page] && now[page][k]) && !Object.values(now).some(s => s[k])) missing.push(k);
}
return {
  release, looked: Object.keys(now), unchanged: same.length, changed,
  ...(missing.length ? { missingFromFile: missing } : {}),
  note: changed.length
    ? 'Build each changed component from this Figma file (read its spec), not from the shipped or stock file. Record it in bbui-components.json.'
    : 'Nothing changed in what was looked at: install the shipped BBUI file if there is one, else stock.',
};
