# Start here (for the agent)

Someone gave you the link to this repository and asked to use it for their project. This file
is the whole procedure. Read it to the end before doing anything, then follow it in order.

BBUI is a design system in Figma that mirrors shadcn/ui, with a matching theme for code. With it,
you build from a Figma frame using stock shadcn components, and you can send code changes back
to Figma. This repository has no application in it. It holds what a project needs: the link to
the Figma library, the theme, the skill and the tools.

## 0. Get the files

Clone this repository into a temporary folder **outside** the user's project (for example the
system temp folder). Don't clone it into the project and don't add it as a dependency. Below,
`KIT` is that folder.

## If BoilingOS started you

When the request that brought you here came from the BoilingOS app, it already carries answers:
that the folder you are in is the project root (set the app up **in this folder**, never in a
subfolder), the link to the user's copy of the library if they made one, and where the design
screens go (a Figma project link: create the design file there; a file link: work in that file;
neither: a page inside the library copy), and for a new project the framework, unless it says to
ask. Treat those as answered and don't ask them again. Skip question 3 ("What first"): only set
up, then stop and say what you did. When the folder is empty, say so plainly ("This is a new
project, so I'll create the app here"), not as something missing.
When the screens go in a design file of their own (a project or file link), that file can use
BBUI components only once the user's library copy is published as a team library, which only
they can do. Check whether it is; if not, end with the steps (move the copy from Drafts into a
team project, open it, Assets, then Publish), not an open question. Close by saying their next
session starts from the BoilingOS dashboard, not by telling them to open an agent in the folder.

## 1. Ask the user where they want to start

Ask these in one round, as short multiple-choice questions, before changing anything. Skip a
question the user has already answered.

1. **The code.** Is this a new project, or an existing one?
   - New: which framework? Next.js (recommended), Vite or Astro. And what should the app be
     called?
   - Existing: look at it first (step 2) and tell them what you found.
2. **Figma.** Do they already have their own copy of the BBUI library file?
   - Yes: ask for a link to it.
   - No: you will help them make one during setup (step 4). This is the normal path.
   - They don't use Figma at all: set up the code only, and write `"figmaFile": null` in
     `bbui.json`. Tell them the designs can be brought into Figma later from the code.
   Don't offer "later" as an equal choice. Code and library drift apart from the first change,
   and the tools that keep them together need the library to exist.
3. **What first.** After setup, do they want to: build a frame that exists in Figma; design
   something new in Figma with BBUI and then build it; or only get set up for now?

## 2. Check what is there

- `node -v` (18 or newer) and `git --version`.
- **The Figma tools.** You need the Figma MCP server with the `use_figma` tool. Follow that
  plugin's own rules when you use it (it asks you to load its `figma-use` skill and open a
  session first). Check this **before installing anything**. If you don't have it and the user
  wants Figma, stop here and help them connect it: they need the official Figma plugin for
  their coding agent, signed in to their account, and then a restart of the agent. Carry on
  without it only if they chose not to use Figma. Don't try another route into Figma.
- **An existing project:** does it have `components.json` (shadcn)? Tailwind v4? Which
  `style` does `components.json` name? BBUI's components match `radix-vega`. If the project
  uses another style, say so plainly: the theme will still install, but components will not
  match the Figma library until they are re-added from the vega preset. Let the user decide.

## 3. Set up the code

**New project:**

```bash
npx shadcn@latest init -t next -b radix -p vega -n <app-name>   # or -t vite / -t astro
```

Add `--yes` to shadcn commands; without it they stop at a prompt you can't answer. The command
creates the folder `<app-name>` itself, so that folder must not exist yet. Tell the user the app
will be in that folder and ask if that is fine. If the app belongs at the root of the current
folder (always the case when BoilingOS started you), scaffold into a subfolder and move it up
with care:

1. Before scaffolding, list what the current folder already holds, hidden files included.
2. Scaffold into a subfolder named after the app. Give it a name nothing in the folder has.
3. Compare names. If anything the subfolder holds (`.gitignore`, `README.md`, `.git`, …) already
   exists in the current folder, stop: say which names clash and ask the user, never overwrite.
   An empty folder, or one holding only `boilingos.json` and `.boilingos/`, has no clash.
4. Move everything up, hidden files included, and remove the now-empty subfolder. If the
   scaffold made its own `.git` there and the current folder is already a repository, delete
   the subfolder's `.git` instead of moving it.
5. Check `package.json`'s `name` is the app's name, then run the install once more from the
   root so nothing points at the old path.

**The app's folder is the project's
root from here on**: the kit's files and the agent instructions go inside it, and the user
should start their agent in that folder next time. Say so at the end of setup.

**Every project, from the project's root:**

1. Copy the kit's files in:
   - `KIT/bbui/` → `bbui/` (the list of where BBUI is not stock, the spec reader, the theme, the
     project check)
   - `KIT/skills/bbui/` → `.claude/skills/bbui/` (the skill for Claude Code). For another agent,
     the same file is a plain document: point the project's agent instructions at
     `bbui/README.md`.
2. Install the theme: `npx shadcn@latest add bbui/theme.json --yes`. Without `--yes` it stops
   at a prompt and writes nothing, and every colour is wrong from then on. It writes BBUI's colours, radius,
   shadows and font names into the global CSS file.
3. Fonts: the theme names Geist and Geist Mono but can't ship them. In Next.js: `npm i geist`; in
   `app/layout.tsx` remove the scaffold's `next/font/google` loaders and their variable classes,
   import `GeistSans` from `geist/font/sans` and `GeistMono` from `geist/font/mono`, and put
   `GeistSans.variable`, `GeistMono.variable` and `font-sans` on `<html>`. Then add to the end
   of the global CSS file:
   ```css
   @theme inline {
     --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
     --font-mono: var(--font-geist-mono), ui-monospace, monospace;
   }
   ``` Elsewhere, `@fontsource-variable/geist` and
   `@fontsource-variable/geist-mono`.
4. Write `bbui.json` at the project's root:
   ```json
   { "kit": "<the version in KIT/VERSION>", "library": "<the release their Figma copy was made from, or null>", "figmaFile": "<file key of their copy, or null>", "figmaLink": "<link, or null>" }
   ```
5. Add a short section to the project's agent instructions. If `CLAUDE.md` only imports
   `AGENTS.md` (the Next.js scaffold does this), add it to `AGENTS.md`, outside any generated
   block. Otherwise use `CLAUDE.md`, creating it if there is neither:
   ```markdown
   ## BBUI
   This project uses BBUI. Before building from a Figma design, sending a change back to Figma,
   or customising a component, use the `bbui` skill (`.claude/skills/bbui/SKILL.md`).
   The Figma library and kit version are in `bbui.json`.
   ```
6. Run the dev server once and check the theme is in: the page answers, the global CSS file
   has BBUI's colours (`--primary: oklch(0.216 0.006 55.808)` in `:root`), and, if you can open
   a browser, the body's font is Geist. The scaffold follows the computer's light or dark
   setting, and setup leaves that as it is. BBUI builds are checked in **Light**, so force
   Light when you measure. This is how every BBUI project works, not a finding: leave it out
   of what you tell the user at the end of setup.
7. If the project is a git repository, commit this clean state (ask first if the project
   existed before). Sending changes back to Figma later relies on `git diff`.

Don't add components yet. They are added when something is built, after checking the Figma
library for each one (the `bbui` skill, section 2): the library is the source of truth, and a
component the team changed there is built from Figma, not installed as shipped.

**An existing project that already has components:** run `node bbui/code-check.mjs --record` once
now, so later changes in code can be told apart from what was there at setup. If the user says
they already changed components away from stock, list those and plan to bring them into the
Figma library (the `bbui` skill, section 6) before any screen is built in Figma.

## 4. The Figma library

Each team works in **its own copy** of the BBUI library file, so they can customise it.

**You cannot duplicate a Figma file yourself.** Figma's tools let you read and edit a file, and
create an empty one, but not copy one. So the user makes the copy, and it takes one click:

1. Give them this link and ask them to open it while signed in to Figma:
   `https://www.figma.com/design/z3oVZGAZkevTikqSE57teO/BBUI-Public-v2/duplicate`
   It makes a copy of BBUI in their drafts and opens it; nothing else to click.
2. Ask where the copy should live: which team and project. Tell them to move it there in Figma
   (drag it from Drafts, or file menu → *Move to project*) and to rename it if they like. You
   can't move files either. Don't bring up publishing it as a team library unless they ask; it
   isn't needed to design inside the copy.
3. Ask them to paste the link to their copy. Take the file key from it
   (`figma.com/design/<fileKey>/…`) and write it into `bbui.json`.
4. Check it with `use_figma` (read-only): the file should have an `Index` page, header pages
   `Stock`, `Extended` and `Custom`, and a `.bbui-baseline` page (the record of the release the
   copy was made from; `bbui/library-check.js` reads it to tell what the team changes later).
   The `README` text on that page ends with `Release <version>, <date>`: write that version
   into `bbui.json` as `library`. If it does, tell them it is connected and which version
   their copy is. If you can't open
   it, the Figma account connected to you can't see the file: say that, don't guess.

5. **A place for the project's screens.** Ask before creating it: a page in their copy named
   after the project (for example `Orbit`), placed after `Utility components`. Screens built
   there can use every library component without the library being published. Write the page
   name into `bbui.json` as `designPage`. If their team publishes the copy as a team library
   and wants screens in a separate file, use that file instead and record its key.

The fonts Geist and Geist Mono must be available in their Figma (both are on Google Fonts, which
Figma includes).

## 5. Start

Tell the user in a few lines what is now in place and what isn't. Then do what they chose in
question 3, following the `bbui` skill:

- **Build an existing frame:** ask for the link to the frame, then skill section 1 onwards.
- **Design something new:** ask what it is and where in their copy it should go. Build it in
  Figma from the library's components, variables and text styles, never from drawn shapes, and
  show them the result before writing code.
- **Only set up:** stop here. Tell them the one thing to say next time: "build this frame" with
  a link.

## If something doesn't work

Say what failed and what you tried. Don't work around a missing Figma connection, a file you
can't open, or a project that isn't on shadcn by inventing a different setup.
