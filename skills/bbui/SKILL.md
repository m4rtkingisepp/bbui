---
name: bbui
description: Use before writing or changing any code that implements a design made with BBUI (a Figma file built from BBUI components), before sending a code change back to that Figma file, and when someone customises a BBUI component. Covers reading the build spec from Figma, building with stock shadcn radix-vega components, what BBUI adds or overrides, checking the match, the code-to-Figma return path, and recording customised components.
---

# Building with BBUI

BBUI is a design system in Figma that mirrors shadcn/ui. Its components follow shadcn's
**radix-vega** preset, so a design made with BBUI is built from stock `shadcn add` components
plus the BBUI theme. Everything this skill refers to is in the `bbui/` folder of this project,
put there when BBUI was set up. `bbui.json` at the project's root names the team's Figma file.

**You need:** the Figma MCP server with the `use_figma` tool (the official Figma plugin), and a
link to a frame in the team's own copy of the BBUI Figma file. Take the file key and node id from the
link (`figma.com/design/<fileKey>/…?node-id=8846-1222` → node `8846:1222`).

## 1. Read the spec, don't look at the picture

Run `bbui/read-spec.js` with `use_figma` (paste the file's contents as the code). `NODE_ID`,
`INNER` and `TEXT_MAX` are constants on its first code line: edit them there.
It prints the frame's variable modes, then for every layer: layout (direction, gap, padding,
sizing as `fix/fill/hug`), fill and stroke tokens, radius, text style and text, and for every
component instance its variant properties, including nested ones such as
`Button variant=outline {.Button(label=…, size=lg)}`. Content placed in a slot is listed under
`slot`. After a layout, two words give the alignment along and across it (`min`, `center`,
`max`, `between`). Icon instances are named after their Lucide icon. Run it again with `INNER = true` for what is inside each distinct instance (heights,
paddings); that is what you check code components against.

- **Size lives on the nested dot-component.** `Button` carries `variant` and `state`; `size` is
  on `.Button` inside it. Read both.
- **Not in the spec:** positions, line heights, hover and focus states, hidden layers.
- **Icons** are Lucide with a 1.25 px stroke that does not scale:
  `size={16} strokeWidth={1.25} absoluteStrokeWidth`. Icons inside stock components stay stock.

## 2. The Figma library comes first

The team's own BBUI library file (`figmaFile` in `bbui.json`) is the source of truth for every
component. A component's name does not tell you it is stock: someone may have changed it in the
library since the copy was made. So **before you install or write any component**:

1. Paste `bbui/library-check.js` into `use_figma` on the library file, with `ONLY` set to the
   component pages the design uses (`['Badge', 'Stepper']`). It is read-only and compares each
   component with the release the copy was made from.
2. For each component it reports:
   - **unchanged** → install the shipped file. If `bbui/components/index.json` lists it, first
     install anything in its `needs`, then
     `npx shadcn@latest add bbui/components/<name>.json --yes --overwrite`: that is BBUI's own
     file, with its extensions already in. Otherwise `npx shadcn@latest add <name>` (stock).
     Then `node bbui/code-check.mjs --record <name>`, so a later change in code can be seen.
   - **extended** (new options only) or **custom** (something released was altered, or the
     component is new) → the Figma component is what you build. Read its spec with
     `bbui/read-spec.js`, start from the shipped file if one exists, and change the code to
     match Figma: every new option, every altered value. Never install the shipped file and
     stop there.
3. Record each changed component in `bbui-components.json` (section 7) the first time you build
   it, with what the check reported.
4. A component already in the project is checked the same way before you reuse it in a new
   build: if Figma changed since, update the code first.

If the check says the file has no `.bbui-baseline` page, it cannot tell what changed. Read every
component the design uses from Figma and compare it with the shipped file yourself.

## 3. Build with stock components

- **Project:** a shadcn project on the `radix-vega` preset with the BBUI theme installed
  (`bbui/theme.json`). That is done at setup.
- **Components:** installed as section 2 says, in `components/ui/`. Don't hand-apply a
  `bbui/preset.md` entry to a component BBUI ships as a file.
- **Then read `bbui/preset.md`.** It lists where BBUI is not stock: extensions (options BBUI
  adds, such as Button `xl` or Badge `success`) and overrides (stock values BBUI replaces, such
  as the Dialog title). The components in `bbui/components/index.json` already have their
  entries in the shipped file. For any other entry, apply the code change to the stock file,
  commented.
- **Then read `bbui-components.json`** if the project has one: each entry is a component this
  team made extended or custom. Build it as the entry says.
- **Strokes:** a stroke marked `bdr` in the spec is counted in layout, so a CSS `border` matches.
  Without `bdr` it sits inside the box: use `inset-ring`.
- **Text styles map one to one** to Tailwind (`text-4xl/semibold` → `text-4xl font-semibold`;
  `font-mono/text-sm` → `font-mono text-sm leading-relaxed`);
  tokens map by name (`muted/default` → `bg-muted`, `success/10` → `bg-success/10`).
- **Fonts in Next.js:** use the `geist` package, remove the scaffold's `next/font/google`
  loaders, put `GeistSans.variable` and `GeistMono.variable` on `<html>`, and point
  `--font-sans` and `--font-mono` at them in a later `@theme inline` block.
- **Files that arrive as dependencies** of another component (`sidebar` brings `sheet`,
  `input`, `tooltip` and others) stay stock until the design uses them; apply `preset.md`
  entries only for components the design shows.
- **Stock parts inside a plain frame.** When a design uses parts of a component inside an
  ordinary frame (sidebar menu buttons in a column, say), use the stock parts and lay them out
  in app code with the frame's own gap and padding; give them the provider they need
  (`SidebarProvider`, `TooltipProvider`). Don't edit the stock container to fit one frame.
- **One component per file, by origin:** stock in `components/ui/`, BBUI's own components (no
  shadcn source) in `components/bbui/`, parts of this app in the app's own folder.

## 4. Record what was built from what

Keep a `figma-map.json` next to the app and name code sections after the Figma layers (add a
role where layers share a name: `_section:intro`). The return path needs it.

```json
{ "fileKey": "<file key>", "routes": { "/": { "source": "app/page.tsx", "frame": "8846:1222",
  "sections": { "Header": "8846:1223", "_section:intro": "8846:1301" } } } }
```

## 5. Check the match

At the frame's width and in the frame's mode (Light unless the spec's first line says Dark),
compare each section's height in the browser with the spec, then the sizes of buttons, badges
and other components. `node bbui/measure-page.mjs <url>` prints the size of every element
tagged `data-figma="<layer name>"`, and of every button and badge. **The goal is the same component, not the same
pixel:** the right variant, size step, colour, radius and font everywhere, and sections within a
few pixels. Don't add overrides or spend rounds to remove a 1–2 px difference
(`bbui/preset.md`, "Accepted differences"). A whole size step off (32 against 36) is a missed
value.

## 6. Sending a code change back to Figma

This also covers a project that was built in code first and comes to Figma later.

**Components before screens.** Run `node bbui/code-check.mjs`. Every component it lists as
CHANGED differs in code from what was installed, so the Figma library is behind. Make the same
change to that component in the library first (section 7: new options make it extended, altered
ones make it custom), record it, then `node bbui/code-check.mjs --record <name>`. Only then
build or update screens, and only from library components: nothing on a screen is drawn by
hand to imitate a changed component.

If `library-check.js` reports the same component as changed in Figma too, both sides moved.
Stop and ask the user which one wins; don't merge them yourself.

1. Take the change from `git diff` (for a new file, diff against a fresh `shadcn add`).
2. Find the layer through `figma-map.json` and the layer names.
3. Apply it with the library's own properties: `setProperties` for a variant, the nested text
   property for a label, clone a sibling for a new item. Use library instances, variables and
   text styles. Never paste a capture and never detach.
4. Work on a copy of the frame unless asked to change the original, and **compare the copy with
   the original straight after cloning**: a clone re-runs layout and can collapse content.
5. Re-read the changed section with `read-spec.js` and compare sizes with the browser.

## 7. When someone customises a component

Anyone may change a component to their liking; it works as long as the change is recorded. The
states, the entry format and both directions are in `bbui/preset.md` under "Customising":

1. Decide the state: a stock value changed (or a component shadcn doesn't have) is **custom**;
   only new options under new names is **extended**.
2. Make the Figma change on the component in the team's own copy of the library, and mark its
   description (`Custom: …` or `Extension: …`). Comment the code change the same way.
3. Add the entry to `bbui-components.json` next to `components.json`, with a `measure` row for
   each changed or added variant.
4. Make the other side match, then run the project check (`bbui/check/README.md`).

A difference that is **not** recorded is a fault, not a customisation: ask whether it is meant,
then fix it or record it. Don't override stock in app code to hide it.

## Common mistakes

| Mistake | Fix |
|---|---|
| Building from a screenshot or from memory of shadcn | Run `read-spec.js` first, both modes. |
| Passing `size="lg"` and trusting it | Check the component's height against the inner spec. |
| A section 1–2 px taller than Figma | Accepted; if it is a CSS border where the spec has no `bdr`, use `inset-ring`. |
| Overriding a stock component where it is used | Check `bbui/preset.md` and `bbui-components.json` first. If the difference is in neither, report it. |
| Drawing a changed component by hand on a Figma screen | Run `node bbui/code-check.mjs`; change the library component first, then use its instance. |
| Installing a component because its name is a stock one | Run `bbui/library-check.js` for it first. The library may have changed it; then Figma is what you build. |
| Finding a Figma page by exact name | Component page names are indented; compare `p.name.trim()`. |
