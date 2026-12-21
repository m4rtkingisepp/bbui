// Read-only. Measures the BBUI Master components listed in checks.json: sizes, insets, radius,
// font, and fill, text and stroke colours resolved for Light and Dark, opacity and focus ring.
// `node compare.mjs --figma-script` prints this file with the checks filled in. Run that with the
// Figma MCP `use_figma` tool and save the returned array as figma.json in the work dir.
const CHECKS = __CHECKS__;
const W = { Thin: 100, Light: 300, Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };
const cols = await figma.variables.getLocalVariableCollectionsAsync(); const all = await figma.variables.getLocalVariablesAsync(); const byId = Object.fromEntries(all.map(v => [v.id, v]));
const modeCol = cols.find(c => c.name === 'Mode'); const MODES = { l: modeCol.modes.find(m => m.name === 'Light').modeId, d: modeCol.modes.find(m => m.name === 'Dark').modeId };
const res = (v, modeId) => { for (let i = 0; i < 10; i++) { const col = cols.find(c => c.id === v.variableCollectionId); const x = v.valuesByMode[col.id === modeCol.id ? modeId : col.modes[0].modeId];
    if (x && x.type === 'VARIABLE_ALIAS') { v = byId[x.id]; continue; } if (x && x.color) { const inner = res(byId[x.color.id], modeId); return inner && { ...inner, a: inner.a * x.opacity / 100 }; } return x && typeof x.r === 'number' ? { r: x.r, g: x.g, b: x.b, a: x.a === undefined ? 1 : x.a } : null; } return null; };
const pack = c => c ? [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), Math.round(c.a * 100) / 100] : null;
const paintIn = (p, m) => { if (!p || p.visible === false || p.type !== 'SOLID') return null; const b = p.boundVariables && p.boundVariables.color; if (b && byId[b.id]) { const c = res(byId[b.id], MODES[m]); if (!c) return null; return pack({ ...c, a: c.a === 1 ? (p.opacity === undefined ? 1 : p.opacity) : c.a }); } return pack({ ...p.color, a: p.opacity === undefined ? 1 : p.opacity }); };
const both = p => { const l = paintIn(p, 'l'), d = paintIn(p, 'd'); return l || d ? { l, d } : null; };
const first = arr => (arr && arr !== figma.mixed ? arr.find(p => p.visible !== false) : null);
const firstText = n => { let t = null; const w = x => { if (t || x.visible === false) return; if (x.type === 'TEXT') { t = x; return; } if ('children' in x) for (const c of x.children) w(c); }; w(n); return t; };
const byName = (root, name) => { const q = [...(root.children || [])]; while (q.length) { const n = q.shift(); if (n.name === name && n.visible !== false) return n; if ('children' in n) q.push(...n.children); } return null; };
const out = [];
for (const c of CHECKS) { const [pageName, compName, variant, ...path] = c.figma;
  try { let top; if (c.figmaId) { top = await figma.getNodeByIdAsync(c.figmaId); if (!top) throw new Error('no node ' + c.figmaId); } else {
    const page = figma.root.children.find(p => p.name.trim() === pageName) || figma.root.children.find(p => p.name.replace(/^[^A-Za-z]+/, '') === pageName); if (!page) throw new Error('no page ' + pageName); await page.loadAsync();
    const comp = page.findOne(x => (x.type === 'COMPONENT_SET' || (x.type === 'COMPONENT' && x.parent.type !== 'COMPONENT_SET')) && x.name === compName); if (!comp) throw new Error('no component ' + compName);
    top = comp.type === 'COMPONENT_SET' ? comp.children.find(v => v.name === variant) : comp; if (!top) throw new Error('no variant ' + variant); }
    let n = top; for (const p of path) { const k = byName(n, p); if (!k) throw new Error('no layer ' + p); n = k; }
    const hasStroke = n.strokes && n.strokes.length > 0 && first(n.strokes); const counted = !!n.strokesIncludedInLayout && hasStroke; const sw = side => counted ? (n.strokeWeight === figma.mixed ? n['stroke' + side + 'Weight'] : n.strokeWeight) : 0;
    const t = firstText(n); let fs = null, fw = null; if (t && t.fontSize !== figma.mixed) { fs = t.fontSize; fw = t.fontName !== figma.mixed ? (W[t.fontName.style.replace(/\s/g, '')] || t.fontName.style) : null; }
    let op = 1; for (let x = n; x; x = x.parent) { if (typeof x.opacity === 'number') op *= x.opacity; if (x === top) break; }
    const ringFx = (n.effects || []).find(e => e.visible !== false && e.type === 'DROP_SHADOW' && e.spread === 3); let ring = null;
    if (ringFx) { const b = ringFx.boundVariables && ringFx.boundVariables.color; ring = b && byId[b.id] ? { l: pack(res(byId[b.id], MODES.l)), d: pack(res(byId[b.id], MODES.d)) } : { l: pack(ringFx.color), d: pack(ringFx.color) }; }
    const strokeW = hasStroke ? (n.strokeWeight === figma.mixed ? Math.max(n.strokeTopWeight, n.strokeBottomWeight, n.strokeLeftWeight, n.strokeRightWeight) : n.strokeWeight) : 0;
    out.push({ id: c.id, w: Math.round(n.width * 100) / 100, h: Math.round(n.height * 100) / 100, pad: [n.paddingTop || 0, n.paddingRight || 0, n.paddingBottom || 0, n.paddingLeft || 0].map(x => Math.round(x * 10) / 10), border: [sw('Top'), sw('Right'), sw('Bottom'), sw('Left')],
      radius: typeof n.topLeftRadius === 'number' ? n.topLeftRadius : (typeof n.cornerRadius === 'number' ? n.cornerRadius : 0), gap: n.itemSpacing || 0, fontSize: fs, fontWeight: fw,
      bg: both(first(n.fills)), text: t ? both(first(t.fills)) : null, stroke: strokeW ? both(first(n.strokes)) : null, opacity: Math.round(op * 100) / 100, ring });
  } catch (e) { out.push({ id: c.id, error: e.message }); } }
return JSON.stringify(out);
