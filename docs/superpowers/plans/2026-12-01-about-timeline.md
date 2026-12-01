# About timeline implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the About page's empty `experience` list with a native, scroll-revealed timeline that shows work entries and selected projects on one rail.

**Architecture:** One authored `timeline` array in `src/content/about.ts` (a union of `work` and `project` entries). A pure `resolveTimeline()` turns it into what the page renders, resolving project slugs against `src/content/projects` and dropping unknown ones. A server-rendered `Timeline` component draws the rail with the existing `Line` primitive (`edge="start"`), so no new animation system, dependency, or design language is introduced.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4, GSAP/Lenis reveal clock, Vitest, Playwright, pnpm.

**Spec:** No separate spec. This is a bounded change approved in conversation on 2026-12-01; the approved design is recorded verbatim under **Design Decisions** below.

---

## Change contract

| Field | Value |
| --- | --- |
| **Scope** | About page only: data model, resolver, timeline component, one Playwright spec, one existing spec updated. |
| **Non-goals** | No changes to `/work`, project data, Home, nav, footer, SEO, or the reveal system. No new dependencies. No ReactBits/`motion`/`framer-motion`. No cards, gradients, shadows or rounded panels. |
| **Acceptance criteria** | 1) `/about` renders a `Timeline` section with one entry per seeded timeline item. 2) A project entry links to `/work/<slug>`; a work entry renders `Role · Company` and no link. 3) An unknown project slug is dropped, never rendered as a broken link. 4) An empty timeline removes the whole section, including its heading. 5) The rail and its node stay inside a 390px viewport. 6) With `prefers-reduced-motion: reduce`, all entries are visible and the rail is drawn at full length. |
| **Risk** | MEDIUM — a visible page change; a wrong Tailwind arbitrary value or a stale `experience` assertion breaks the page or the suite. No shared module is modified. |
| **Blast radius** | `/about` render output, plus `tests/structure.spec.ts` (which currently asserts the experience section must *not* exist). |
| **Validation** | `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm exec playwright test tests/structure.spec.ts tests/about-timeline.spec.ts`, screenshots at 390 and 1440. |
| **Rollback** | `git revert` the two commits. The old data shape is preserved until Task 2, so Task 1 is independently revertible. |

## Global Constraints

- **Package manager is pnpm.** Every command below uses `pnpm`. Never `npm install`.
- **No new dependencies.** `package.json` must not change. The reveal system (`Line`, `TextReveal`) already exists.
- **The working tree has uncommitted owner work** (globals.css, work page, projects, lab, etc.). Never run `git checkout`, `git stash`, `git reset`, `git clean`, or `git add -A`/`git add .`. Stage only the files each task lists.
- **Do not touch files outside each task's file list.**
- **Tokens only.** Spacing comes from `var(--space-*)`; colour from `var(--color-*)` or the `text-fg*` / `bg-lime` / `bg-bone` utilities. No raw hex, no raw px for spacing except the two documented node dimensions.
- **Copy rules.** No lorem, no invented job history, no placeholder text on screen. Project entries reuse repo data (`title`, `year`, `role`, `tagline`).
- **Reduced motion and no-JS must show the final state**: entries visible, rail at full length. The existing `Line` and `TextReveal` handle this; do not add an animation that fights them.
- **Commit messages are given verbatim** at the end of each task. One commit per task.

## Review Focus

1. `timeline: []` or a typo'd slug → the section disappears entirely (no lonely heading, no broken link). — Task 1 tests unknown-slug dropping; Task 2's component returns `null` on an empty list.
2. A 390px viewport → the rail and its node must not push past the page gutter. — Task 2 Playwright geometry test.
3. `prefers-reduced-motion: reduce` → entries visible and rail drawn at full length. — Task 2 Playwright `--line-p` test.
4. Keyboard and screen reader → the case-study link has a unique accessible name and the visible focus ring is unchanged. — Task 2 Playwright link-name test; the site-wide focus ring comes from `--focus-ring`.
5. A `work` entry → renders `Role · Company`, no `<a>`, and the period in the mono column. — Task 1 resolver test + Task 2 component markup.

## Design Decisions

The approved design, recorded so the executor does not re-litigate it:

- **One rail, not per-row borders.** A single `Line as="ol" edge="start"` with `border-s` draws the vertical line top-to-bottom on enter. Per-row `border-t` would compete with the rail.
- **One node per entry.** A 7px dot sits on the rail, vertically centred on the period's first line. The newest entry (index 0) is `bg-lime`; the rest are `bg-bone/40`. The accent stays scarce.
- **Period column on desktop, stacked on mobile.** `md:grid-cols-[11rem_minmax(0,1fr)]` matches the existing experience block; below `md` the period sits above the title.
- **Project entries link, work entries do not.** Work entries carry no URL in the data, so no link is invented.
- **Order is authored order.** Never parse or sort the period strings.
- **Heading becomes "Timeline"**, because the section now mixes work and projects. The section count uses the existing `padStart(2, "0")` pattern.

---

### Task 1: Timeline model and resolver

**Files:**
- Modify: `vitest.config.mts`
- Modify: `src/content/about.ts`
- Create: `src/features/about/timeline.ts`
- Create: `src/features/about/timeline.test.ts`

**Interfaces:**
- Produces: `TimelineEntry` (exported type union) and `timeline: TimelineEntry[]` in `src/content/about.ts`.
- Produces: `TimelineItem` and `resolveTimeline(entries: readonly TimelineEntry[]): TimelineItem[]` in `src/features/about/timeline.ts`.
- `TimelineItem` is `{ kind: "work" | "project"; period: string; title: string; org?: string; summary: string; href?: string }`.

- [ ] **Step 1: Teach Vitest the `@/` alias**

Vitest does not read `tsconfig.json` paths (verified: a probe importing `@/content/projects` fails with `Cannot find package`). Open `vitest.config.mts` and make exactly these two changes.

Add above the `defineConfig` import:

```ts
import { fileURLToPath } from "node:url";
```

Add a `resolve` block immediately before `test: {`:

```ts
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
```

The file must still start with `import { defineConfig } from "vitest/config";` after the new import.

- [ ] **Step 2: Write the failing resolver test**

Create `src/features/about/timeline.test.ts` with exactly this content:

```ts
import { describe, expect, it } from "vitest";

import type { TimelineEntry } from "@/content/about";
import { aboutData } from "@/content/about";

import { resolveTimeline } from "./timeline";

describe("resolveTimeline", () => {
  it("maps a work entry and leaves it unlinked", () => {
    const entries: TimelineEntry[] = [
      {
        kind: "work",
        period: "2024 — Present",
        role: "Frontend Developer",
        company: "Studio X",
        summary: "Built the marketing site.",
      },
    ];

    expect(resolveTimeline(entries)).toEqual([
      {
        kind: "work",
        period: "2024 — Present",
        title: "Frontend Developer",
        org: "Studio X",
        summary: "Built the marketing site.",
      },
    ]);
  });

  it("reads a project's title, year, role and tagline", () => {
    expect(resolveTimeline([{ kind: "project", slug: "anom-creative" }])).toEqual([
      {
        kind: "project",
        period: "2026",
        title: "Anom Creative",
        org: "Development",
        summary: "Brand systems that think, move and evolve.",
        href: "/work/anom-creative",
      },
    ]);
  });

  it("lets the entry override the project tagline", () => {
    const [item] = resolveTimeline([
      { kind: "project", slug: "anom-creative", summary: "Two weeks, motion-first." },
    ]);

    expect(item.summary).toBe("Two weeks, motion-first.");
  });

  it("drops an unknown slug and keeps the order of the rest", () => {
    const items = resolveTimeline([
      { kind: "project", slug: "not-a-project" },
      {
        kind: "work",
        period: "2024",
        role: "Developer",
        company: "Studio X",
        summary: "Shipped the site.",
      },
    ]);

    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("Developer");
  });

  it("resolves every seeded timeline entry", () => {
    expect(resolveTimeline(aboutData.timeline)).toHaveLength(
      aboutData.timeline.length,
    );
  });
});
```

- [ ] **Step 3: Run the test and verify it fails**

Run: `pnpm exec vitest run src/features/about/timeline.test.ts`

Expected: FAIL — `Failed to resolve import "./timeline"` (or "Cannot find module"). The alias step alone must not introduce a failure.

- [ ] **Step 4: Add the type and the seed data**

In `src/content/about.ts`, keep `ExperienceEntry` and the `experience` field for now (the page still uses them). Add the new type after `ExperienceEntry`:

```ts
export type TimelineEntry =
  | {
      kind: "work";
      /** e.g. "2024 — Present" */
      period: string;
      role: string;
      company: string;
      /** One line: what was built, not a list of duties. */
      summary: string;
    }
  | {
      kind: "project";
      /** A slug from src/content/projects. An unknown slug is dropped. */
      slug: string;
      /** Optional: what you did. Falls back to the project's tagline. */
      summary?: string;
    };
```

Change the exported object's type to include the new field, above `experience`:

```ts
  timeline: TimelineEntry[];
```

Add the seeded array immediately before `experience: []`:

```ts
  timeline: [
    { kind: "project", slug: "anom-creative" },
    { kind: "project", slug: "fambam" },
  ],
```

Both slugs exist in `src/content/projects/projects.ts` with `year: "2026"`, `role: "Development"`. Their summaries fall back to their real taglines, so no copy is invented and nothing duplicates.

- [ ] **Step 5: Implement the resolver**

Create `src/features/about/timeline.ts` with exactly this content:

```ts
import type { TimelineEntry } from "@/content/about";
import { getProject } from "@/content/projects";

export type TimelineItem = {
  kind: TimelineEntry["kind"];
  /** Mono label in the period column: a period for work, a year for a project. */
  period: string;
  title: string;
  /** The company (work) or the project's role (project). */
  org?: string;
  summary: string;
  /** Project entries only: the case-study route. */
  href?: string;
};

/**
 * Turns authored entries into what the timeline renders.
 *
 * An entry that names a project that no longer exists is dropped rather than
 * rendered as a broken link. The order of the survivors is the order authored,
 * never parsed from the strings.
 */
export function resolveTimeline(
  entries: readonly TimelineEntry[],
): TimelineItem[] {
  const items: TimelineItem[] = [];

  for (const entry of entries) {
    if (entry.kind === "work") {
      items.push({
        kind: "work",
        period: entry.period,
        title: entry.role,
        org: entry.company,
        summary: entry.summary,
      });
      continue;
    }

    const project = getProject(entry.slug);
    if (!project) continue;

    items.push({
      kind: "project",
      period: project.year,
      title: project.title,
      org: project.role,
      summary: entry.summary ?? project.tagline,
      href: `/work/${project.slug}`,
    });
  }

  return items;
}
```

- [ ] **Step 6: Run the test and verify it passes**

Run: `pnpm exec vitest run src/features/about/timeline.test.ts`

Expected: `Test Files  1 passed (1)` and `Tests  5 passed (5)`.

- [ ] **Step 7: Verify nothing else moved**

Run: `pnpm typecheck`

Expected: no output (exit 0).

Run: `pnpm test`

Expected: `Test Files  1 failed | 15 passed (16)`, `Tests  1 failed | 92 passed (93)`. The only failure is the **pre-existing** one:

```
FAIL  src/features/transition/route-curtain-geometry.test.ts > route curtain constants > keeps the original timing values
AssertionError: expected 1.2 to be 1.1
```

It comes from the owner's uncommitted work. **Do not fix it.** If any other test fails, stop and report.

- [ ] **Step 8: Commit**

```bash
git add vitest.config.mts src/content/about.ts src/features/about/timeline.ts src/features/about/timeline.test.ts
git commit -m "feat(about): add timeline model and resolver"
```

---

### Task 2: Timeline component and About integration

**Files:**
- Create: `src/features/about/Timeline.tsx`
- Create: `tests/about-timeline.spec.ts`
- Modify: `src/app/about/page.tsx`
- Modify: `src/content/about.ts`
- Modify: `tests/structure.spec.ts`

**Interfaces:**
- Consumes: `TimelineItem`, `resolveTimeline` from Task 1; `Line`, `TextReveal`, `LinkLine`, `displaySection`.
- Produces: `Timeline({ items }: { items: readonly TimelineItem[] })`, a server component that returns `null` for an empty list.

- [ ] **Step 1: Write the failing Playwright spec**

Create `tests/about-timeline.spec.ts` with exactly this content:

```ts
import { expect, test } from "./support/fixtures";

test.describe("About timeline", () => {
  test("renders one entry per seeded item and links the case study", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about");

    const section = page.locator('[data-section="timeline"]');
    await expect(section).toBeVisible();
    // The heading is split into spans by the reveal, so assert on its id.
    await expect(page.locator("#timeline-title")).toHaveText("Timeline");

    const entries = section.locator("ol > li");
    await expect(entries).toHaveCount(2);

    const first = entries.first();
    await expect(first).toContainText("Anom Creative");
    await expect(first.locator("h3")).toContainText("Development");
    await expect(
      first.getByRole("link", { name: "Anom Creative case study" }),
    ).toHaveAttribute("href", "/work/anom-creative");
  });

  test("mobile: the rail and its node stay inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/about");

    const section = page.locator('[data-section="timeline"]');
    await expect(section).toBeVisible();

    const sectionBox = await section.boundingBox();
    expect(sectionBox).not.toBeNull();
    expect(sectionBox!.x).toBeGreaterThanOrEqual(0);
    expect(sectionBox!.x + sectionBox!.width).toBeLessThanOrEqual(390);

    const node = section.locator("[data-timeline-node]").first();
    const nodeBox = await node.boundingBox();
    expect(nodeBox).not.toBeNull();
    expect(nodeBox!.x).toBeGreaterThanOrEqual(0);
    expect(nodeBox!.x + nodeBox!.width).toBeLessThanOrEqual(390);
  });

  test("reduced motion: entries and the rail show their final state", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");

    const rail = page.locator('[data-section="timeline"] ol');
    const entries = rail.locator("> li");
    await expect(entries).toHaveCount(2);
    await expect(entries.first()).toBeVisible();

    const railWidth = await rail.evaluate(
      (element) => getComputedStyle(element).borderInlineStartWidth,
    );
    expect(railWidth).toBe("1px");

    const lineProgress = await rail.evaluate((element) =>
      (element as HTMLElement).style.getPropertyValue("--line-p"),
    );
    expect(lineProgress).toBe("1");
  });
});
```

- [ ] **Step 2: Run the spec and verify it fails**

Run: `pnpm exec playwright test tests/about-timeline.spec.ts`

Expected: 3 failed — the section `[data-section="timeline"]` is not found. Playwright starts its own dev server; the first run may take up to 3 minutes.

- [ ] **Step 3: Create the component**

Create `src/features/about/Timeline.tsx` with exactly this content:

```tsx
import Line from "@/features/motion/Line";
import LinkLine from "@/features/ui/LinkLine";
import TextReveal from "@/features/ui/TextReveal";
import { displaySection } from "@/features/ui/styles";

import type { TimelineItem } from "./timeline";

type Props = {
  items: readonly TimelineItem[];
};

/**
 * The About timeline: one drawn rail, one node per entry, a mono period column
 * and the role or project beside it. Project entries carry a case-study link;
 * work entries have no URL, so none is invented.
 *
 * The rail is the existing `Line` primitive on its start edge, so it draws with
 * the same reveal clock as every other rule on the site. The node sits in the
 * ol's start padding: `ps-[var(--space-3)]` is 24px, the 7px dot is offset
 * `-1.75rem` so its centre lands on the 1px border, and `z-10` keeps the dot
 * above the rail pseudo-element painted by `Line`.
 */
export default function Timeline({ items }: Props) {
  if (items.length === 0) return null;

  return (
    <Line
      as="section"
      edge="top"
      aria-labelledby="timeline-title"
      data-section="timeline"
      className="mt-[var(--space-8)] border-t pt-[var(--space-3)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-[var(--space-3)]">
        <TextReveal id="timeline-title" as="h2" className={displaySection}>
          Timeline
        </TextReveal>
        <span className="font-label text-t-14 uppercase tracking-[var(--track)] text-warm">
          {String(items.length).padStart(2, "0")}
        </span>
      </div>

      <Line
        as="ol"
        edge="start"
        className="m-0 mt-[var(--space-5)] grid list-none gap-0 border-s p-0 ps-[var(--space-3)]"
      >
        {items.map((item, index) => (
          <li
            key={`${item.kind}-${item.title}-${index}`}
            className="relative grid gap-[var(--space-1)] py-[var(--space-3)] md:grid-cols-[11rem_minmax(0,1fr)] md:gap-[var(--space-5)]"
          >
            <span
              aria-hidden="true"
              data-timeline-node=""
              className={`absolute start-[-1.75rem] top-[1.95rem] z-10 h-[7px] w-[7px] rounded-full ${
                index === 0 ? "bg-lime" : "bg-bone/40"
              }`}
            />

            <TextReveal
              as="span"
              split="words"
              className="font-label text-t-14 uppercase tracking-[var(--track)] text-warm"
            >
              {item.period}
            </TextReveal>

            <div>
              <TextReveal
                as="h3"
                className="m-0 font-display text-title font-semibold"
              >
                {item.org ? `${item.title} · ${item.org}` : item.title}
              </TextReveal>
              <TextReveal
                as="p"
                className="m-0 mt-[var(--space-1)] max-w-[var(--measure-body)] text-body text-fg-muted"
              >
                {item.summary}
              </TextReveal>
              {item.href ? (
                <LinkLine
                  href={item.href}
                  ariaLabel={`${item.title} case study`}
                  className="mt-[var(--space-2)] inline-flex min-h-11 items-center text-t-16"
                >
                  View case study
                </LinkLine>
              ) : null}
            </div>
          </li>
        ))}
      </Line>
    </Line>
  );
}
```

- [ ] **Step 4: Wire it into the About page**

In `src/app/about/page.tsx`:

a. Add these imports after `import PortraitFigure from "@/features/about/PortraitFigure";`:

```tsx
import Timeline from "@/features/about/Timeline";
import { resolveTimeline } from "@/features/about/timeline";
```

b. Add this module constant after the existing `const focus = [...]` line:

```tsx
const timelineItems = resolveTimeline(aboutData.timeline);
```

c. Change the destructure from

```tsx
  const { experience, stack, cv } = aboutData;
```

to

```tsx
  const { stack, cv } = aboutData;
```

d. Delete the whole block that starts with `      {experience.length > 0 ? (` and ends with `      ) : null}` (lines 132–178 today, the one containing `aria-labelledby="experience-title"`), and put this in its place:

```tsx
      <Timeline items={timelineItems} />
```

Do not touch the `Stack` section, the `SkillMatrix`, or the facts column. `Line`, `TextReveal` and `displaySection` are still used elsewhere on the page; keep their imports.

- [ ] **Step 5: Remove the old data shape**

In `src/content/about.ts`, delete the `ExperienceEntry` type, the `experience: ExperienceEntry[];` field and the `experience: []` entry. Keep `timeline`, `stack`, `cv`. Update the file's header comment so it no longer mentions `experience`:

```ts
/**
 * About-page data.
 *
 * The page renders only the sections that have data, so nothing here is a
 * placeholder on screen. `timeline` is authored in display order: newest
 * first. Project entries name a project slug and inherit its title, year,
 * role and tagline; add `summary` only when the project's own line is not
 * what you did. Fill `cv` when it is real.
 */
```

- [ ] **Step 6: Update the existing structure spec**

`tests/structure.spec.ts` currently asserts the About page must NOT have an experience section (lines 31–33). Replace:

```ts
    // experience and cv are empty in src/content/about.ts, so no placeholder
    // section and no dead download link may ship.
    await expect(page.locator("#experience-title")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /download cv/i })).toHaveCount(0);
```

with:

```ts
    // The timeline has real entries, so it must render; cv is still empty, so
    // no dead download link may ship.
    await expect(page.locator("#timeline-title")).toBeVisible();
    await expect(page.locator("#experience-title")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /download cv/i })).toHaveCount(0);
```

Also change that test's title from `"renders the facts column and stack, and hides empty sections"` to `"renders the facts column, stack and timeline, and hides empty sections"`.

- [ ] **Step 7: Typecheck, unit tests, lint**

Run: `pnpm typecheck`

Expected: no output (exit 0). If the compiler reports `experience` anywhere, Step 5 was incomplete.

Run: `pnpm test`

Expected: `Test Files  1 failed | 15 passed (16)`, `Tests  1 failed | 92 passed (93)` — only the pre-existing route-curtain failure from Task 1, Step 7.

Run: `pnpm lint`

Expected: `✖ 23 problems (0 errors, 23 warnings)`. Warnings are pre-existing. **Zero errors**; no new warning may name `Timeline.tsx`, `timeline.ts`, `page.tsx` or either spec.

- [ ] **Step 8: Run the browser specs**

Run: `pnpm exec playwright test tests/structure.spec.ts tests/about-timeline.spec.ts`

Expected: `10 passed` (the 3 new tests plus all 7 in `structure.spec.ts`). If the mobile geometry test fails, the dot offset is wrong — re-check `start-[-1.75rem]` against `ps-[var(--space-3)]`, not the viewport.

- [ ] **Step 9: Capture the visual evidence**

Start the dev server on the port the evidence script expects:

```bash
pnpm dev --port 3000
```

Wait until `http://localhost:3000/about` responds. In a second terminal:

```bash
pnpm evidence
```

Open `audit-shots/editorial/390-about.png` and `audit-shots/editorial/1440-about.png` and confirm:

- The `Timeline` heading sits below Stack, with the `02` counter on the right.
- One continuous vertical hairline, with two dots sitting exactly on it.
- The first dot is lime, the second is a dim bone.
- On 390px the period sits above the title, nothing is clipped, and the dot is not on the screen edge.

Then stop the dev server. `audit-shots/` is generated output and must not be committed.

- [ ] **Step 10: Commit**

```bash
git add src/features/about/Timeline.tsx src/app/about/page.tsx src/content/about.ts tests/about-timeline.spec.ts tests/structure.spec.ts
git commit -m "feat(about): replace the experience list with a timeline"
```

---

## Final verification (run all, in order)

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm exec playwright test tests/structure.spec.ts tests/about-timeline.spec.ts
git status --short
```

Pass conditions:

- `typecheck`: exit 0, no output.
- `test`: the only failing file is `route-curtain-geometry.test.ts` (pre-existing).
- `lint`: 0 errors, 23 warnings.
- Playwright: 10 passed.
- `git status --short`: the owner's pre-existing modified files are unchanged, and no new untracked file except `docs/superpowers/plans/2026-12-01-about-timeline.md` if it was never committed.

If any step contradicts this plan, **stop and report the exact command and output** rather than improvising a fix. The plan's decisions (one rail, authored order, tagline fallback) are approved; a deviation is a new decision.

## Follow-up (owner only — not the executor)

- Add real work entries at the top of `timeline` in `src/content/about.ts`:

```ts
  { kind: "work", period: "2025 — Present", role: "…", company: "…", summary: "…" },
```

- Replace a project's inherited tagline with what you actually did by adding `summary` to that entry.
- The Playwright count assertion `toHaveCount(2)` tracks the seeded entries. When you add an entry, update that number in the same change.
- After the change is verified, write the Engineering note in Anytype space `n7h3tm` (what changed, why, alternatives, evidence, risk, open question).
