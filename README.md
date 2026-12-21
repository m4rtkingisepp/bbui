# BBUI

A design system in Figma that mirrors shadcn/ui, made so that a coding agent can work between
the design and the code: build a Figma frame with stock shadcn components, and send code
changes back to Figma.

This repository has no application in it. It is where a project gets BBUI from.

## Use it

1. Make a folder for your project (or open an existing one) and start your coding agent in it.
2. Paste this repository's link and say: **"Let's use this for our project."**

The agent asks where you want to start, sets up the code, and helps you make your own copy of
the Figma library. To read designs and write back, your agent needs Figma's official plugin connected to your
Figma account (in Claude Code: `/plugin`, install `figma`, then sign in when it asks).

**If you are an agent:** read `START.md` and follow it.

## What is in here

| Path | What |
|---|---|
| `START.md` | The setup procedure the agent follows. |
| `skills/bbui/SKILL.md` | The skill: how to build from a BBUI design, check the match, send changes back, and record customised components. |
| `bbui/preset.md` | Where BBUI is not stock shadcn radix-vega, and the stock / extended / custom rule. |
| `bbui/read-spec.js` | Prints the build spec of a Figma frame. |
| `bbui/theme.json` | The BBUI theme as a shadcn registry item: colours (Light and Dark), radius, shadows, font names. |
| `bbui/check/` | Compares your customised components in code with your Figma components. |
| `VERSION` | The BBUI version: one number for this kit and the Figma library. |
| `CHANGELOG.md` | What changed in each version, and what the numbers mean. |

## What to expect

- Components come from shadcn's `radix-vega` preset, unchanged. BBUI adds a theme and a short
  list of extensions and overrides.
- The match between Figma and code is the same component, not the same pixel: differences of a
  pixel or two are accepted.
- Tested with Claude Code, in Light, on desktop-width designs.
