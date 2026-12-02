# Portfolio

An editorial English portfolio. The hero is a full-bleed liquid-chrome WebGL
surface; the navigation is a header that hands over to a circular trigger past
30% of the viewport and opens a modal panel from the inline-end edge. Every
route — `/`, `/work`, `/blog`, `/about`, `/contact` and their detail pages — is
built.

## Stack

| | |
|---|---|
| Framework | Next.js 16.4 (App Router, Turbopack; static routes + one API route) |
| Language | TypeScript, strict |
| Styling | Tailwind CSS 4 (`@theme` tokens, no JS config) |
| 3D | three.js 0.187, imperative, no react-three-fiber |
| Motion | GSAP 3.15 (core + ScrollTrigger, driving Lenis) |

## Running

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # static build
pnpm typecheck
pnpm test
pnpm lint
pnpm poster       # regenerate the fallback images (needs dev or start running)
pnpm og           # regenerate the Open Graph image (needs a server on :3100)
```

The site used to be bilingual. Old `/en/*` and `/ar/*` URLs permanently redirect
to the un-prefixed paths, declared in `next.config.ts` — no proxy or middleware
hop.

## How the hero is put together

```
src/app/page.tsx                        server: builds the real HTML
src/features/hero/Hero.tsx              server: the section + the h1 wordmark
src/features/hero/HeroStage.tsx         client: decides whether WebGL may exist
src/features/hero-scene/scene.ts        three.js, no React
src/features/hero-scene/mercuryScene.ts the renderer: waves + composite
src/features/hero-scene/glsl/*.ts       mercury, ripple and composite shaders
src/features/hero-scene/math.ts         pure helpers (tested)
```

`scene.ts` never imports React. React mounts it, feeds it pointer and scroll
values, and disposes it. The scene returns `sessionStorage`-free state only —
it has no idea the page exists. That boundary is why the renderer can be
replaced — or driven from ScrollTrigger later — without touching the page.

### The scene

A fullscreen mercury surface with a live wave simulation, and the wordmark
refracted through it. There is no mesh, no light rig and no environment map:
every pixel of metal is a function, so the frame is as sharp as the display and
nothing has to download before it can render.

- **One quad.** Two fullscreen triangles. The wave state lives in a ping-pong
  pair of half-float render targets and propagates a damped wave equation;
  the cursor injects a capsule of force along the path it travelled, so fast
  strokes leave one continuous wake.
- **Procedural studio.** The metal reflects a sky gradient, two long light
  strips and one tight sun — not an HDRI. Metal is only what it reflects, so
  every highlight in the frame is one of those four sources.
- **Dispersion is in the shading.** Each RGB channel reflects a slightly
  different normal, which is where the red/blue fringing on the crests comes
  from.
- **The wordmark is real HTML**, layered over the canvas: the h1 for search
  engines and screen readers, the LCP text, and nothing else. It is painted at
  first paint with no JavaScript and no entrance animation — an entrance that
  starts hidden turns the first seconds into a black screen while a phone
  downloads the scene. No effect is applied to it; hover belongs to the surface.
  Pointer moves travel through the text, so dragging anywhere on the hero (the
  word included) disturbs the liquid shape itself.
- **Calm by design.** The drift speeds and the wave energy are deliberately
  low: the surface reads as slow liquid, not a storm.

### Whether the engine runs at all

`HeroStage` owns that decision. The scene module is imported lazily, inside an
effect, after the checks below.

| Condition | Rendered | three.js started |
|---|---|---|
| Any width, WebGL 2, motion allowed | live canvas over the poster | yes |
| `prefers-reduced-motion` or Save-Data | poster (a real frozen frame) | no |
| No WebGL 2 | poster | no |
| Hero scrolled out of view | paused | already loaded |

There is **no viewport gate**: the surface is shading, not tessellation, so a
phone runs the same shader as a desktop. WebGL 2 is required because the wave
state lives in half-float render targets.

Reduced motion and Save-Data skip the renderer entirely — no loop, no GPU
context — but the chunk is still part of Next's client graph, so this saves
execution and battery, not bytes. The byte win is the renderer swap (OGL or
hand-rolled WebGL2).

`?t=<seconds>` freezes the drift at a fixed moment for QA and for the poster
pipeline.

### Poster

`public/poster/*` is captured from the live scene, never mocked up, so the
still always matches the material. `scripts/poster.mjs` screenshots the canvas
element with the HTML wordmark hidden; the poster is the liquid alone and the
text stays live on top. Fixing `t` makes the output reproducible across runs.

Regenerate after any change to the material or the type tokens in
`globals.css`.

## How the navigation is put together

```
src/features/navigation/nav.ts              destinations and labels
src/features/navigation/menu-store.ts       pause signal shared with the hero scene
src/features/navigation/SiteHeader.tsx      client: header, 30% threshold, trigger
src/features/navigation/MenuOverlay.tsx     client: native <dialog>, focus, Escape
src/app/layout.tsx                          server: shell, copy, header/footer
src/content/copy.ts                         the site's copy, typed
src/app/globals.css                         panel, lip, stagger
```

- The panel is a native `<dialog>` opened with `showModal()`: focus trap, Esc and
  inertness come from the platform. A Tab-wrap handler keeps cycling in-document.
- The rounded leading edge is **not** `clip-path`: a `6vw` lip holds a `775%`-wide
  ellipse that collapses to zero, so the edge curves into a straight line.
- The panel is **bone with ink text**, not ink. The reference's dark panel reads
  because its page is light; against the near-black hero a dark panel and its
  curve disappear. Inverting the surface is what makes the shape legible.
- The panel enters from the right, the reading edge of the page.
- The hero scene stops while the menu is open (`menu-store`), including when a
  tab switch or an IntersectionObserver callback would otherwise resume it.
- Strings stay server-rendered; the client header receives values, not the copy
  module, so the page ships no translation runtime.
- The header is absolute and scrolls away; the trigger is fixed and appears past
  30% of the viewport (and is always visible below 768px).

Browser QA lives in `tests/` and runs against the dev server:

```bash
pnpm playwright test --project=chromium
```

`tests/editorial-routes.spec.ts` covers routing, navigation, the drawer, footer
targets, overflow and the legacy redirects; `tests/contact-form.spec.ts` covers
the form states; `tests/hero-liquid-compression.spec.ts` covers the scene.

## Measured

Measured on this machine, production build (`gzip -9`), 1440×900.

| | |
|---|---|
| Initial route JS (`/`) | ~194 KB gz |
| Scene chunk (three + the scene) | 131 KB gz |
| GSAP + ScrollTrigger / Lenis | 44 KB gz / 11 KB gz |
| Poster, desktop AVIF / WebP | 9 KB / 18 KB |
| Poster, mobile AVIF / WebP | 6 KB / 13 KB |
| Project stills (source) | 2880×1800 WebP q92 |
| Project stills (delivered) | AVIF q90, 20–95 KB per card |
| Project recording | 1280×800 VP9 CRF 30, 1.3–3.2 MB, lazy |

Project media is captured by `pnpm capture:work`: stills at 2× device scale,
phone screens at 2×, and a 1440-wide scroll recording encoded to 1280 VP9. Next
delivers AVIF q90; the 0.4 MB WebP q75 variants are gone. Recordings preload
nothing and only download when they enter the viewport.

The scene is a separate chunk, but Next flushes it as an `async` script in the
HTML: it downloads in parallel with the first paint rather than after the
effect runs. It is off the critical path, not deferred. The headline does not
wait for it in either case — with JavaScript disabled the h1 is still painted.

Measured on a 390×844 viewport, 4× CPU throttle and 1.6 Mbps: the h1 is on
screen at **724 ms** and is the LCP element at **1.86 s**. Before the entrance
was removed it appeared at **3.1 s**, and the LCP was the 14px header wordmark.

## Project thumbnails

The work cards use a real capture of each live site, never a mockup.
`pnpm capture:thumbs` regenerates them. It is a standalone Playwright script:
it never runs `next dev`, so no dev indicator can appear in a shot.

```bash
pnpm capture:thumbs             # every project
pnpm capture:thumbs al-ghaith   # one project (positional, or --only=al-ghaith)
```

- **Output** — `public/projects/<slug>.webp` at 1440×900 (16:10, the card ratio,
  sharp for 2× displays) plus a 24×15 blur data URL written to
  `src/content/projects/thumbnails.generated.ts`.
- **Per-project behaviour** lives in `scripts/thumbnails.config.ts`: readiness
  selector, an overlay to wait until it detaches, a video freeze time, an
  optional crop and scroll position. The URL comes from
  `src/content/projects/projects.ts`.
- **Determinism** — the capture waits for `document.fonts.ready` and network
  idle, then freezes CSS motion so a marquee is never caught mid-word and a
  paused video is nudged through a play/pause cycle so the sought frame is
  actually painted (headless Chromium does not repaint a paused `<video>`).

### Add a project

1. Add it to `src/content/projects/projects.ts` with a `url`.
2. Optional: add a `thumbnailOverrides[slug]` entry in
   `scripts/thumbnails.config.ts` for intro/overlay/video handling.
3. Run `pnpm capture:thumbs <slug>`.

### Override an image by hand

Put a hand-made image at `public/thumbnails/overrides/<slug>.webp` (or
`.png` / `.jpg` / `.jpeg`). It always wins: the script skips capturing that
project and builds the card image from your file.

## Content

All editable content lives in `src/content/`. You never edit a component to
write text.

### Add a project

Edit `src/content/projects/projects.ts` and add one object to the `projects`
array. Required fields: `slug`, `title`, `tagline`, `role` (a short line that
starts with what you did), `year`, `stack`, `blocks`, `cover`, `coverAlt`. Add
`draft: true` to keep it out of production while you write.

### Add a post

Create `src/content/blog/<slug>.mdx`. The frontmatter is the source of truth;
the body is the content. Reading time is computed from the body length.

| Field | Required | Notes |
|---|---|---|
| `title` | yes | The post title. |
| `slug` | yes | URL segment; must be unique. |
| `date` | yes | ISO `YYYY-MM-DD`. |
| `summary` | yes | One sentence; used for the index, meta and RSS. |
| `tags` | no | `[tag, tag]`. |
| `projectSlug` | no | Must match an existing project slug. |
| `draft` | no | `true` hides the post in production. |
| `cover` | no | Path to a cover image. |

### Publish a draft

Set `draft: false` in the frontmatter (or remove the line). Drafts are visible
in `pnpm dev` and excluded from the index, sitemap, RSS and direct URLs in
production.

### Image sizes

- Hero / mockups: `2880×1800` (16:10), WebP.
- Phone screens: `9:19.5` (tall), WebP.

### Validation

`pnpm build` runs `scripts/validate-content.mjs` and fails with a clear message
if a post references a missing `projectSlug`, a slug is duplicated, or a
required field is empty on a non-draft item.

## Sharing and search

- **One origin** comes from `NEXT_PUBLIC_SITE_URL` (set it in production; Vercel's
  production domain is the fallback). Every canonical, Open Graph URL and the
  sitemap are built from it.
- **One metadata helper** is `pageMetadata()` in `src/lib/seo.ts`. It emits an
  absolute title, a canonical, matching Open Graph/Twitter fields and the shared
  image. A page that sets `openGraph` must name the image explicitly, because it
  replaces the inherited object.
- **The image** is `src/app/opengraph-image.jpg` (1200×630, 62 KB) captured from
  the real hero by `pnpm og`; `twitter-image.jpg` is the same file. Regenerate it
  after changing the hero or the wordmark.
- **`sitemap.ts` / `robots.ts`** derive from the project and post data, so a new
  project appears without editing either file.
- **`not-found.tsx`** is the styled 404; it is the only page with no CTA chapter.

## Contact delivery

`src/app/api/contact/route.ts` validates the message and sends it through
Resend over plain `fetch` — no SDK, no dependency. Set:

- `RESEND_API_KEY`
- `CONTACT_TO` — one address, or several separated by commas
- `CONTACT_FROM` — a sender verified on your domain

With any of them missing the route answers 503 and the form composes a `mailto:`
instead, so the button never claims a delivery that did not happen. Spam
protection is a hidden honeypot plus a 10 KB body cap. There is deliberately no
in-memory rate limit (on serverless it counts per instance and disappears on a
cold start) and no client-supplied timer (a bot can lie about it, and a fast
autofill user would be punished). Put Cloudflare Turnstile with server-side
siteverify, or the platform's WAF, in front before the form is advertised
widely.

## Changing things

- **Type and colour** are tokens in `globals.css`: five display/statement steps
  and three ink levels (`fg`, `fg-muted`, `fg-subtle`, all above 4.5:1). A
  component picks a role, never a size or an alpha.
- **All copy** lives in `src/content/copy.ts` — the name under `hero.name`,
  navigation labels under `nav`, and so on. No translation runtime is involved.
- **About data** lives in `src/content/about.ts`. `experience` and `cv` are empty
  on purpose: the page renders those sections only when they have data, so no
  placeholder ships. `stack` is the toolset this site is built with.
- **Social links** live in `src/content/socials.ts` (GitHub, X, LinkedIn,
  Instagram, WhatsApp). An empty `href` is omitted from the footer and the menu,
  so you can fill them in one at a time without shipping dead labels.
- **Project media** is regenerated by `pnpm capture:work` (needs the live sites
  and ffmpeg). Stills are WebP q92 at 2×; Next serves AVIF q90. The recording is
  VP9 CRF 30 at 1280 and preloads nothing.
- **The wordmark typography** is `.hero-wordmark` in `src/app/globals.css`. The
  bottom crop is `--wordmark-drop` (a negative margin). The only transform is
  the small scroll lag — there is no entrance and no filter.
- **The surface** dials — wave force, amplitude, dispersion, sheen, warp — are
  the constants at the top of `mercuryScene.ts`; the drift speeds are inside
  `glsl/mercury.ts`.
