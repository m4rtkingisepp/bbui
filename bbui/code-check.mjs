#!/usr/bin/env node
// BBUI code check: which components in this project differ from what was installed?
// The mirror of library-check.js. Run it from the project root before sending anything to
// Figma: a component changed in code must be changed in the Figma library first, so screens
// can be built from library components.
//
//   node bbui/code-check.mjs                 report
//   node bbui/code-check.mjs --record        remember every component file as it is now
//   node bbui/code-check.mjs --record badge  remember these (run right after installing them)
//
// The record is bbui/installed.json: one hash per component file, taken when it was installed.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const args = process.argv.slice(2), record = args.includes('--record');
const names = args.filter(a => !a.startsWith('--'));
const hash = s => createHash('sha256').update(s.replace(/\r\n/g, '\n').trim()).digest('hex').slice(0, 16);
const dirs = ['components/ui', 'src/components/ui', 'components/bbui', 'src/components/bbui'].filter(existsSync);
if (!dirs.length) { console.error('No components/ui folder here. Run this from the project root.'); process.exit(2); }
const files = dirs.flatMap(d => readdirSync(d).filter(f => /\.(tsx|jsx|vue|svelte|astro)$/.test(f)).map(f => join(d, f)));
const key = f => f.replace(/^src\//, '');
const name = f => f.split('/').pop().replace(/\.\w+$/, '');
const RECORD = 'bbui/installed.json';
const installed = existsSync(RECORD) ? JSON.parse(readFileSync(RECORD, 'utf8')) : {};

// what BBUI ships, to say where a file came from
let shipped = {};
try { for (const c of JSON.parse(readFileSync('bbui/components/index.json', 'utf8'))) shipped[c.target] = c; } catch {}
const shippedHash = c => { try { return hash(JSON.parse(readFileSync(`bbui/components/${c.name}.json`, 'utf8')).files[0].content); } catch { return null; } };

if (record) {
  let n = 0;
  for (const f of files) {
    if (names.length ? !names.includes(name(f)) : false) continue;
    const from = shipped[key(f)] && shippedHash(shipped[key(f)]) === hash(readFileSync(f, 'utf8')) ? 'bbui' : installed[key(f)]?.from ?? 'stock';
    installed[key(f)] = { hash: hash(readFileSync(f, 'utf8')), from, date: new Date().toISOString().slice(0, 10) };
    n++;
  }
  writeFileSync(RECORD, JSON.stringify(installed, null, 2) + '\n');
  console.log(`recorded ${n} component file${n === 1 ? '' : 's'} in ${RECORD}`);
  process.exit(0);
}

const changed = [], unknown = [], same = [];
for (const f of files) {
  const was = installed[key(f)];
  if (!was) unknown.push(f);
  else if (was.hash !== hash(readFileSync(f, 'utf8'))) changed.push({ f, was });
  else same.push(f);
}
const gone = Object.keys(installed).filter(k => !files.some(f => key(f) === k));
console.log(`${same.length} unchanged since installed`);
for (const { f, was } of changed) console.log(`CHANGED   ${f}   (installed ${was.date} from ${was.from === 'bbui' ? "BBUI's file" : 'stock shadcn'})`);
for (const f of unknown) console.log(`UNKNOWN   ${f}   (not recorded when it was added: compare it with the Figma component yourself)`);
for (const k of gone) console.log(`REMOVED   ${k}`);
if (changed.length || unknown.length) {
  console.log('\nBefore building any screen in Figma: make each CHANGED component match in the Figma library');
  console.log('(new options → extended, altered ones → custom), record it in bbui-components.json, then');
  console.log('run this again with --record <name>. See `git diff` on the file for what changed.');
}
process.exit(changed.length || unknown.length ? 1 : 0);
