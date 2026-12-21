// Read-only. Prints the build spec of one frame: layout, tokens, text styles, and for every
// component instance its set name, variant properties and the nested variants (for example
// Button › .Button size). Run with the Figma MCP `use_figma` tool before writing any code for
// that frame. Set NODE_ID (from the link: node-id=8846-1222 → '8846:1222'); the page is found
// from it. Set INNER to true to also print what is inside each distinct instance (heights,
// paddings, radius, text style), which is how you check a code component's size. Output is
// capped near 46 KB: run it per section (use the ids it prints) if the frame is large.
// Reading it: `#id` after each name; `bdr` means the stroke is counted in layout (use a CSS
// border), no `bdr` means it sits inside the box (use inset-ring or subtract it from padding);
// `stroke:token/t-r-b-l` gives stroke weights per side when they differ; text is cut at TEXT_MAX
// (lower it if the output hits the cap). The first line says which variable modes the frame uses.
// `fix/hug` after a frame is its horizontal/vertical sizing; `clip` means it clips its content;
// `op50` is a node opacity of 50 %; content placed in an instance's slot is listed under `slot`.
// After `p<paddings>` come the alignments along and across the layout: min, center, max, between.
// Icon instances carry their Lucide icon's name.
const NODE_ID = '8843:35', INNER = false, TEXT_MAX = 400;
const root0 = await figma.getNodeByIdAsync(NODE_ID);
let page = root0; while (page && page.type !== 'PAGE') page = page.parent;
await figma.setCurrentPageAsync(page);
const vn = async id => id ? ((await figma.variables.getVariableByIdAsync(id))?.name ?? '?') : null;
const paint = async arr => { if (!arr || arr === figma.mixed || !arr.length) return null; const p = arr.find(x => x.visible !== false); if (!p) return null;
  if (p.type !== 'SOLID') return p.type; const v = await vn(p.boundVariables?.color?.id); return (v || 'raw') + (p.opacity !== undefined && p.opacity < 1 ? '@' + Math.round(p.opacity * 100) : ''); };
const setName = async n => { const mc = await n.getMainComponentAsync(); return mc?.parent?.type === 'COMPONENT_SET' ? mc.parent.name : mc?.name; };
const AL = { MIN: 'min', CENTER: 'center', MAX: 'max', SPACE_BETWEEN: 'between', BASELINE: 'baseline' };
const box = async n => { let s = '';
  if (n.layoutMode && n.layoutMode !== 'NONE') s += ' ' + (n.layoutMode === 'HORIZONTAL' ? 'row' : 'col') + (n.layoutWrap === 'WRAP' ? '-wrap' : '') + ' gap' + n.itemSpacing + ' p' + [n.paddingTop, n.paddingRight, n.paddingBottom, n.paddingLeft].join('/') + ' ' + (AL[n.primaryAxisAlignItems] || n.primaryAxisAlignItems) + '/' + (AL[n.counterAxisAlignItems] || n.counterAxisAlignItems);
  const f = 'fills' in n ? await paint(n.fills) : null; if (f) s += ' fill:' + f;
  const st = 'strokes' in n ? await paint(n.strokes) : null; if (st) s += ' stroke:' + st + '/' + (n.strokeWeight === figma.mixed ? [n.strokeTopWeight, n.strokeRightWeight, n.strokeBottomWeight, n.strokeLeftWeight].join('-') : String(n.strokeWeight)) + (n.dashPattern?.length ? ' dashed' + n.dashPattern.join('/') : '') + (n.strokesIncludedInLayout ? ' bdr' : '');
  if ('cornerRadius' in n && n.cornerRadius && n.cornerRadius !== figma.mixed) s += ' r' + n.cornerRadius;
  if (n.clipsContent && n.type !== 'INSTANCE') s += ' clip';
  if (n.effectStyleId) s += ' fx:' + (await figma.getStyleByIdAsync(n.effectStyleId))?.name; return s; };
const text = async n => { const st = n.textStyleId && n.textStyleId !== figma.mixed ? (await figma.getStyleByIdAsync(n.textStyleId))?.name : 'mixed';
  return ' [' + st + ' ' + (await paint(n.fills)) + ' ' + n.textAlignHorizontal[0] + '] ' + JSON.stringify(n.characters.slice(0, TEXT_MAX)); };
const head = (n, d) => ' '.repeat(d) + n.type[0] + ' "' + n.name.slice(0, 22) + '" #' + n.id + ' ' + Math.round(n.width) + 'x' + Math.round(n.height) + (typeof n.opacity === 'number' && n.opacity < 1 ? ' op' + Math.round(n.opacity * 100) : '');
const SZ = { FIXED: 'fix', FILL: 'fill', HUG: 'hug' };
const slots = n => { const r = []; const w = x => { for (const c of x.children || []) { if (c.visible === false) continue; if (c.type === 'SLOT') { if (c.children.length) r.push(c); } else w(c); } }; w(n); return r; };
const inner = async (n, d) => { if (n.visible === false) return []; if (n.type === 'TEXT') return [head(n, d) + await text(n)];
  const out = [head(n, d) + await box(n)]; if ('children' in n && d < 6) for (const c of n.children) out.push(...await inner(c, d + 1)); return out; };
const seen = new Set(), innerOut = [];
const line = async (n, d) => { if (n.visible === false) return [];
  if (n.type === 'TEXT') return [head(n, d) + await text(n)];
  if (n.type === 'INSTANCE') { const set = await setName(n);
    const props = Object.entries(n.componentProperties).filter(([, v]) => v.type !== 'SLOT' && v.type !== 'INSTANCE_SWAP').map(([k, v]) => k.split('#')[0] + '=' + String(v.value).slice(0, v.type === 'TEXT' ? TEXT_MAX : 40)).join(',');
    const nested = []; const w = async x => { for (const c of x.children || []) { if (c.visible === false || nested.length >= 12) continue;
      if (c.type === 'INSTANCE') { const vp = Object.entries(c.componentProperties).filter(([, v]) => v.type === 'VARIANT' || v.type === 'TEXT').map(([k, v]) => k.split('#')[0] + '=' + String(v.value).slice(0, v.type === 'TEXT' ? TEXT_MAX : 24)).join(','); nested.push((await setName(c)) + '(' + vp + ')'); }
      await w(c); } }; await w(n);
    const strip = x => x.replace(/(label|title|placeholder|text|code)=[^,)]*/g, '$1=');
    const sig = set + ' ' + strip(props) + ' ' + nested.map(strip).join(';');
    if (INNER && !seen.has(sig)) { seen.add(sig); innerOut.push('## ' + set + ' ' + props, ...await inner(n, 0)); }
    const out = [head(n, d) + ' <' + set + ' ' + props + '>' + (nested.length ? ' {' + nested.join(' ; ') + '}' : '')];
    for (const sl of slots(n)) { out.push(' '.repeat(d + 1) + 'slot ' + Math.round(sl.width) + 'x' + Math.round(sl.height)); for (const c of sl.children) out.push(...await line(c, d + 2)); }
    return out; }
  const out = [head(n, d) + await box(n) + ' ' + (SZ[n.layoutSizingHorizontal] || '-') + '/' + (SZ[n.layoutSizingVertical] || '-')];
  if ('children' in n) for (const c of n.children) out.push(...await line(c, d + 1)); return out; };
const cols_ = await figma.variables.getLocalVariableCollectionsAsync();
const modeLine = 'modes: ' + cols_.map(c => { const id = (root0.resolvedVariableModes || {})[c.id]; const m = c.modes.find(x => x.modeId === id); return c.name + '=' + (m ? m.name : c.modes[0].name); }).join(', ');
const tree = await line(root0, 0);
return (modeLine + '\n' + (INNER ? innerOut : tree).join('\n')).slice(0, 46000);
