# BBUI changelog

What changed in each BBUI release, newest first. The Figma library and this kit share one
version number: the library's `Changelog` page lists the same releases, and the library's
`.bbui-baseline` page records which release a copy was made from.

## Version numbers

- **Major** (`3.0.0`): something released was renamed, removed or reshaped: a component, a
  variant, a property or a token. Designs and code built on the old version may need changes.
- **Minor** (`2.1.0`): new components, variants or tokens. Nothing released changes.
- **Patch** (`2.0.1`): fixes that keep every name and property: a wrong size, colour or
  spacing, a doc text, a tool.

## 2.0.0 (not released yet)

First public release.

- **Figma library:** 217 components on 58 pages, following shadcn/ui's `radix-vega` preset. One
  theme, Mono, in Light and Dark. Pages are grouped as Stock, Extended and Custom, with an
  `Index` page, and every component page has a Playground beside the component frame.
- **Kit:** the setup procedure (`START.md`), the `bbui` skill, the theme, the spec reader, and
  the library and code checks that tell what a team changed on either side.
- **Component files:** BBUI's own file for Avatar, Badge, Button, Input, Label, Progress,
  Toggle, Alert, Dialog, Drawer and Sheet. Every other component is installed as stock shadcn.
