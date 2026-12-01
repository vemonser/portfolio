# Styling contract

How this site turns a design decision into code. The rule is short: **the
design system owns the values, utilities own the layout, CSS owns what utilities
cannot express.**

## 1. Which layer does a style belong in?

| The style needs… | Where it goes |
| --- | --- |
| a pseudo-element (`::before`, `::after`) | a CSS file |
| a transform with more than one state (enter/leave origins) | a CSS file |
| a descendant or combinator selector (`.group:hover .x`) | a CSS file |
| `@media`, `@supports`, `@keyframes` | a CSS file |
| spacing, colour, type size, radius, flex/grid layout | a utility in the TSX |
| a one-off layout that no token covers | a utility, then a token if it repeats |

`globals.css` states the same rule at the "Shared primitives" section: *the few
styles utilities cannot express*. If you are writing a class for something a
utility can do, you are in the wrong layer.

## 2. Tokens are the only source of values

- Spacing: `var(--space-0)` … `var(--space-8)`.
- Type: `text-display-*`, `text-title`, `text-title-sm`, `text-body`,
  `text-small`, `text-label`.
- Colour: `var(--color-*)`, or the `text-fg*` / `bg-lime` / `bg-bone` utilities.
- Sizes the interface draws with: `var(--size-dot)`, `var(--size-node)`.

**A raw `px`/`rem` inside an arbitrary value is a build error.**
`pnpm check:tokens` enforces it. `var(--text-*)`, `var(--size-*)`, `%`, unitless
numbers and `calc()` are fine — they resolve through the system rather than
around it.

**Spacing is Tailwind's scale, not an arbitrary value.** The `--space-*` tokens
are the design's vocabulary, but in markup they are Tailwind steps:

| Token | Value | Step |
| --- | --- | --- |
| `--space-1` | 0.5rem | `2` |
| `--space-2` | 1rem | `4` |
| `--space-3` | 1.5rem | `6` |
| `--space-4` | 3rem | `12` |
| `--space-5` | 6rem | `24` |
| `--space-6` | 10rem | `40` |

So `mt-[var(--space-4)]` is `mt-12`. `check:tokens` rejects the first form.

The reviewed exceptions live in `scripts/token-allowlist.mjs`, each with a
reason. Adding one is a decision a reviewer can reject; keep the list short.

## 3. Logical properties only

The site is written for `dir="ltr"` but must not need a rewrite for a second
language. Use the inline/block axis everywhere:

- `ms-*` / `me-*` / `ps-*` / `pe-*` / `start-*` / `end-*`, never `ml`/`mr`/`pl`/`pr`/`left`/`right`.
- `text-align: start` / `end`, never `left` / `right`.
- `border-inline-start`, `padding-inline`, `margin-inline`, `inset-inline-start`.

`transform-origin` has no logical keywords, so it reads
`var(--origin-start)` / `var(--origin-end)`, which flip under `[dir="rtl"]`.
Adding a language is setting `dir="rtl"` on `<html>` — nothing else.

## 4. Layers, and why they matter

Tailwind declares `theme, base, components, utilities`. **Utilities beat
components**, whatever the specificity. A component rule that fights a utility
will lose, and `!important` is not the answer — fix the layer instead.

- `@theme` — tokens only.
- `@layer base` — the reset, `html`/`body`, the skip link.
- `@layer components` — every feature class. Feature CSS files wrap their
  contents in `@layer components { … }` so they join the same layer.
- `@utility` — a custom utility that works with variants (`hover:`, `md:`).
  Use it for a class the site repeats, e.g. `page-shell`, `grid-12`,
  `section-pad`, `ui-label`. Responsive overrides go **inside** the utility
  with a nested `@media`; a plain `.class` rule in components cannot beat a
  utility.
- unlayered — nothing. If a rule is unlayered it silently outranks utilities.

## 5. Where a feature's CSS lives

Next to the feature, imported by the component that renders it:

```
src/features/navigation/MenuOverlay.tsx   →  import "./nav.css"
src/features/hero/Hero.tsx                →  import "./hero.css"
```

`globals.css` keeps only what is genuinely shared: tokens, the base layer, the
layout primitives (`.page-shell`, `.grid-12`, `.section-pad`), `.link-line`,
`.ui-label`, the reveal gating and the grain.

## 6. Breakpoints

`md:` (768px) and up, from Tailwind. A raw `max-width: 639px` in a feature file
is a smell — it is a second source of truth for the same decision.

## 7. Adding a token

1. Add it to `@theme` in `globals.css` with a comment saying what it is for.
2. Use it. If it has one caller and no obvious second, it is probably an
   allowlist entry instead.
3. Run `pnpm check:tokens` and `pnpm typecheck`.