# Checking your own changes

Compares the components you customised (`bbui-components.json`, see `bbui/preset.md`) in code
with the same components in your copy of the BBUI Figma file, in Light and Dark.

1. `npm i -D puppeteer-core @fontsource-variable/geist`. Copy `layout.tsx` and
   `project-page.tsx` (as `page.tsx`) from this folder to `app/bbui-check/`; if their names end
   in `.txt` here, drop that ending.
   Add one specimen per `measure` row in `bbui-components.json`, tagged `data-check="<id>"`,
   with BBUI's default text (`{{label}}`).
2. With the dev server running:

```bash
W=/tmp/bbui-check; mkdir -p $W
node bbui/check/measure.mjs $W <port> --app . --path /bbui-check --custom bbui-components.json --only-custom
node bbui/check/compare.mjs --figma-script --custom bbui-components.json --only-custom   # run the output with use_figma in your Figma file, save the result as $W/figma.json
node bbui/check/compare.mjs $W --custom bbui-components.json --only-custom
```

Differences of up to 2 px (3 px for widths) pass. Needs Google Chrome.
