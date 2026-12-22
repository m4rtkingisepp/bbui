# Preset: what BBUI takes from shadcn, adds, and overrides

BBUI's components follow shadcn's **radix-vega** preset. This file is the one list of where BBUI
is not the stock preset. **Figma wins** if this file and BBUI Master disagree.

**How it is checked:** `bbui/check/` measures stock components in a browser
against the Figma components. Last run 2026-12-16: 156 of 159 checks pass (sizes within 2 px; colours in Light and Dark,
hover, focus and disabled); the other three are the two overrides and the quirk listed below.
Not in the check: Chart, Scroll Area, Date Picker and Stepper (library-driven or BBUI's own),
and shadows. Colours are measured at the default size only; a Figma read on 2026-12-16 found
that size variants of Button, IconButton, Toggle, Input, Avatar, Alert, Item, Sidebar button,
Attachment and Code Block do not change any colour, so the default covers them. The same day,
168 Button, IconButton and Toggle instances inside other components were compared with their
main variant: the only differences are the intended ones (Button Group's square corners, the
Tabs trigger). Components not in the check's list are set from the preset's values but not
measured.

Three kinds of component value (the state of a whole component, stock, extended or custom,
follows from them; see "Customising" below):

| Kind | Rule | Code |
|---|---|---|
| **Preset** | Everything not listed below. Same as `npx shadcn add <component>` on a `-b radix -p vega` project. | Nothing to do |
| **Extension** | Something BBUI adds that shadcn lacks. It never changes what a shadcn name means. | Add the variant or size to the stock component |
| **Override** | A preset value BBUI replaces on purpose. | Change the stock component, as listed |

## Overrides

Add an override only when the preset's value reads as a fault in a real screen, and the BBUI team agrees.
Each one costs something: an agent writing stock shadcn gets it wrong until the code carries the
change. So keep the list short, and write the code change next to every entry.

| Component | BBUI | radix-vega | Why | Code change |
|---|---|---|---|---|
| Dialog title | `text-lg/semibold` | 14 px medium (the title sets no size and inherits `text-sm` from the dialog) | Too small to read as a heading | `DialogTitle`: add `text-lg font-semibold` |
| Sheet title | `text-base/semibold` | 14 px medium, inherited the same way | Same reason | `SheetTitle`: add `text-base font-semibold` |
| Drawer title | `text-lg/semibold` | medium, no size set | Same reason | `DrawerTitle`: add `text-lg font-semibold` |
| Alert `destructive` | Tinted: `destructive/10` fill, no border, normal text colour | Card fill, border, red text | Matches BBUI's `success`, `warning` and `info` alerts | `Alert variant="destructive"`: `border-transparent bg-destructive/10 text-foreground` |
| Tabs `line` | A list 45 high (8 px above and below 29 px triggers) with a 1 px bottom border; the active tab's 2 px line sits on the trigger's bottom edge | A list 36 high, no border, the line 5 px below the trigger | The library's line tabs were drawn this way and screens are built from them; found when a built page came out 9 px short (2026-12-22) | `TabsList variant="line"`: `h-auto border-b px-1 pt-2 pb-[7px]`; `TabsTrigger` in a line list: `h-[29px]`, `after:bottom-0` |
| ItemMedia `icon` | A 32 px box: `muted` fill, 1 px border, `rounded-sm`, 16 px icon | A bare 16 px icon | The library's Item has the box (it follows shadcn's default style here, not vega); found the same day | `ItemMedia variant="icon"`: add `size-8 rounded-sm border bg-muted` |

In Figma an overridden component says so in its description ("BBUI override: …").

## Extensions

| Component | Extension |
|---|---|
| Button, IconButton, Toggle | `size=xl` (48) |
| IconButton | A component of its own (shadcn uses Button with `size="icon"`) |
| Input | `size=lg` (50) |
| Badge | `size=lg` (28: `h-7 px-2.5 text-sm`) and `xl` (32: `h-8 px-3 text-sm`), both with a 16 px icon and a 6 px gap (`gap-1.5 [&>svg]:size-4!`; the default size keeps stock's 12 and 4); `shape=rectangle` (`rounded-lg`); variants `success`, `warning`, `info` (`bg-success text-success-foreground` and so on); hover, focus and disabled states |
| Alert | `size=sm`; variants `secondary`, `success`, `warning`, `info` (as the `destructive` override: `border-transparent bg-<name>/10 text-foreground`, description in `text-foreground`) |
| Avatar | `size=xs` (20) and `xl` (48) |
| Label, Progress | Colour variants |
| Button | `state=loading` |
| Whole components | Stepper, ProgressCircle, SocialButton, Date Picker |

Extensions are marked "BBUI extension." in the component description.

**Shipped as code:** Avatar, Badge, Button, Input, Label, Progress, Toggle, Alert, Dialog,
Drawer, Sheet, Tabs and Item have their extensions and overrides in a file BBUI ships
(`bbui/components/<name>.json`, installed in place of the stock file). Not
shipped yet: Stepper, Date Picker, ProgressCircle, SocialButton, IconButton, Sonner.

## Where each kind lives in code

One component per file, in a folder that says where it came from:

| Folder | Holds | Rule |
|---|---|---|
| `components/ui/` | Stock shadcn components, as `shadcn add` wrote them | Change a file here only for an extension or override in this document, and comment the change |
| `components/bbui/` | BBUI's own components, which shadcn has no source for (ProgressCircle, Stepper, SocialButton, Date Picker) | One file per component, named like the component. These are what the registry will serve as `@bbui/<name>` |
| `components/site/` (or the app's own folder) | Parts that belong to one app: compositions of the above, placeholders, drawings | Not BBUI. Never import from here into `components/bbui/` |

Code Block, Attachment, Bubble, Message, Marker, Questionnaire and Trace are **stock shadcn**
components, so they live in `components/ui/`, not in `components/bbui/`.

## State tokens (Figma-only)

Vega changes some values in Dark with a second utility (`bg-transparent dark:bg-input/30`), so
there is no single CSS variable to bind. BBUI holds each pair in a `state/*` token in the `Mode`
collection, with a Light and a Dark value. They are not exported to the theme; in code you get
them from the stock component.

| Token | Light | Dark | Used by |
|---|---|---|---|
| `state/outline-bg` | `background` | `input` 30% | Outline Button fill |
| `state/outline-bg-hover` | `muted` | `input` 50% | Outline Button hover |
| `state/outline-border` | `border` | `input` | Outline Button border |
| `state/ghost-bg-hover` | `muted` | `muted` 50% | Ghost Button hover |
| `state/destructive-bg` | `destructive` 10% | `destructive` 20% | Destructive Button and Badge |
| `state/destructive-bg-hover` | `destructive` 20% | `destructive` 30% | Destructive Button hover |
| `state/field-bg` | transparent | `input` 30% | Input, Textarea, Select, Checkbox, Radio |
| `state/switch-off` | `input` | `input` 80% | Switch, unchecked |
| `state/tabs-active-bg` | `background` | `input` 30% | Active tab |
| `state/tabs-active-border` | transparent | `input` | Active tab |
| `state/tabs-inactive-text` | `foreground` 60% | `muted/foreground` | Inactive tab |
| `state/invalid-border` | `destructive` | `destructive` 50% | Invalid field |
| `state/bubble-tinted` | a fixed light tint of `primary` | a fixed dark tint of `primary` | Tinted Bubble. Holds resolved colours, so update it if `primary` changes |
| `state/choice-bg` | transparent | `input` 20% | Questionnaire choice |

One stock quirk BBUI does not copy: in Dark a focused outline button keeps its `input` border in
stock; BBUI shows the ring colour, as in Light.

## Accepted differences (nothing to do)

**The goal is the same component, not the same pixel**. A difference of up to about 2 px in
a size or position, or a line that wraps one word differently, is not a fault: don't report it
as one, don't override stock to remove it, and don't change Figma to chase it. A wrong variant,
size step, colour, radius or font is still a fault.

The ones already known:

| Where | Figma | Stock | Size of the difference |
|---|---|---|---|
| Text width | Figma's text rendering | The browser's | Up to about 1 %, so a long line can wrap one word earlier or later |
| Mono code line | 23 px | 22.75 px | A code block is up to 1 px shorter |
| Input text | Stroke sits inside the 10 px padding | 1 px border plus 10 px padding | Text starts 1 px further right |
| Calendar | Line heights round to whole pixels | 19.2 px weekday row | A month is 292 px against 291.2 |
| Icons inside stock components (accordion, select and calendar chevrons, copy icon) | 1.25 px stroke | Lucide's default 2 px | Stroke weight only. Leave them stock |
| Accordion chevron | On the first text line | Pushed 2 px down (`translate-y-0.5`) | 2 px |
| Code Block header | Right padding 10 px | Padding 16 px with the actions pulled 6 px out | None; the button lands in the same place |
| Tabs trigger | Hugs its label | `flex-1` | None while the list hugs (stock `w-fit`); stretch the list and stock gives equal widths |

## Customising: stock, extended, custom

Anyone using BBUI may change a component to their liking. A change does not break the loop as
long as it is **recorded**, because then an agent building from the design knows the component
is no longer stock. Every component has one of three states:

| State | Means | In Figma | In code |
|---|---|---|---|
| **stock** | Unchanged shadcn radix-vega | Nothing | `components/ui/<name>.tsx` as `shadcn add` wrote it |
| **extended** | Options added under names shadcn doesn't use. Every shadcn name keeps its shadcn value | Description starts "BBUI extension." (ours) or "Extension:" (a project's) | The stock file with the added variant or size, commented |
| **custom** | A shadcn value was changed, or the component isn't in shadcn at all | Description starts "BBUI override:" (ours) or "Custom:" (a project's) | A changed stock file with the change commented, or an own file in `components/bbui/` (ours) or the project's folder |

In BBUI Master the component pages are grouped under `Stock`, `Extended` and `Custom` header
pages, and the `Index` page lists them with what is extended or custom.

BBUI's own extensions and overrides are the two tables above; that makes Button, IconButton,
Toggle, Input, Badge, Avatar, Label and Progress **extended**, and Dialog, Sheet, Drawer, Alert, Tabs, Item,
Stepper, ProgressCircle, SocialButton and Date Picker **custom**. Two more are custom in Figma
with **no code written yet**, so a build of them is stock until it is:

| Component | BBUI in Figma | Stock | Until the code exists |
|---|---|---|---|
| Calendar head `view=month-year` and `view=year` | Month and year as two outline `sm` buttons | With `captionLayout="dropdown"`: plain text with a chevron | Use `view=month` in designs meant to match stock, or accept the stock dropdown look |
| Sonner | Toast built from `.Alert`: 14 px medium title, 400 px wide | sonner's own toast: 13 px title, 356 px wide | Accept stock |

**Which state?** If any value stock shadcn renders has changed (a size, colour, radius or font
on an existing variant, or on the component itself when it has no variants), it is **custom**.
If the change only adds a variant, size or option under a name shadcn doesn't use, and every
existing one still renders as stock, it is **extended**.

**Where the Figma change lives.** In the project's own copy of the library, on the component
itself, keeping its name. Never in BBUI Master: that file changes only when BBUI itself does. A change on one instance in one frame is recorded the same way,
with the frame named.

**How each side is marked.**

- Figma: a line of its own in the component's description, `Custom: <what changed, against
  stock>` or `Extension: <what was added>`. (BBUI's own use `BBUI override:` and
  `BBUI extension`.)
- Code: a comment at the change, `Custom (this project, see bbui-components.json "<key>"): …`
  or `Extension (this project, …): …`.

**The record** is `bbui-components.json` next to the app's `components.json`. One entry per changed component, keyed by the
code file's name (`kbd`, `badge`):

```json
{ "components": { "kbd": {
  "state": "custom",
  "date": "2026-12-16",
  "figma": "file key, component and node ids, and what was changed",
  "code": "the file and classes that carry it",
  "why": "the reason",
  "measure": [ { "id": "kbd", "figmaId": "8944:36", "compare": ["h", "inset", "radius", "font", "colors"] } ],
  "checks": []
} } }
```

- **`measure`** makes the change checkable: each row names the project's Figma node
  (`figmaId`, plus `path` for a nested layer) and what to compare. A row whose `id` is one of
  BBUI's check ids replaces that check; a new id (`badge-brand`) adds one. The project check
  then compares the project's code with the project's Figma component, so later drift on either
  side is caught.
- **`checks`** only mutes: BBUI check ids listed here are reported as `CUSTOM` against stock and
  nothing is compared. Use it when a change can't be measured; prefer `measure`.
- **Changing in Figma first:** change the component, add the description line and the entry,
  then make the code match and name the code in the entry.
- **Changing in code first:** change the file with the comment, add the entry, then make the
  Figma component match (the `bbui` skill, section 5).
- How to run the project check: `bbui/check/README.md`, "Checking a
  project's own changes".

## Not from the preset at all

Colours, the radius scale, shadows and fonts come from BBUI's theme (`@bbui/theme`), not from
vega. One effect to know: vega puts `rounded-md` on controls, and in BBUI's scale that is 6 px.
