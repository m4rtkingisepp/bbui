# BBUI agent kit

What a coding agent needs to build from a BBUI design in Figma and to send changes back. It was
put here when BBUI was set up for this project.

| File | What |
|---|---|
| `.claude/skills/bbui/SKILL.md` | The process, as a Claude Code skill. Other agents: read it as a document before building. |
| `bbui/preset.md` | Where BBUI is not stock shadcn radix-vega: extensions, overrides, accepted differences, and how to record a customised component. |
| `bbui/read-spec.js` | Prints the build spec of a Figma frame. Run it with the Figma MCP `use_figma` tool. |
| `bbui/theme.json` | The BBUI theme as a shadcn registry item. |
| `bbui/measure-page.mjs` | Prints the sizes of a built page's sections, to compare with the spec. |
| `bbui/check/` | Compares your customised components in code with your Figma components. See `bbui/check/README.md`. |

You own these files. To update them, set BBUI up again from its repository.
