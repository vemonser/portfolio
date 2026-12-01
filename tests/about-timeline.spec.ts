import { expect, test } from "./support/fixtures";

const readFillScale = async (page: import("@playwright/test").Page) =>
  page.locator("[data-timeline-fill]").evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    if (!transform || transform === "none") return 1;
    return new DOMMatrixReadOnly(transform).m22;
  });

const scrollToTimeline = async (page: import("@playwright/test").Page) => {
  await page.evaluate(() => {
    const list = document.querySelector('[data-section="timeline"] ol');
    if (!list) return;
    const rect = list.getBoundingClientRect();
    window.scrollTo(
      0,
      window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2,
    );
  });
  await page.waitForTimeout(900);
};

test.describe("About timeline", () => {
  test("renders one entry per seeded item, with the case study linked", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about");

    const section = page.locator('[data-section="timeline"]');
    await expect(section).toBeVisible();
    // The heading is split into spans by the reveal, so assert on its id.
    await expect(page.locator("#timeline-title")).toHaveText("Timeline");

    const entries = section.locator("ol > li");
    await expect(entries).toHaveCount(5);

    // Oldest first: the OnCreation role opens the rail, the newest closes it.
    await expect(entries.first()).toContainText("OnCreation");
    await expect(entries.first()).toContainText("2023 — 2025");
    await expect(entries.first().locator("a")).toHaveCount(0);
    await expect(entries.last()).toContainText("Freelance Frontend Developer");
    await expect(entries.last()).toContainText("2026 — Present");

    // The project entry carries the real capture and the case-study link.
    const project = section.getByRole("link", {
      name: "Anom Creative case study",
    });
    await expect(project).toHaveAttribute("href", "/work/anom-creative");
    await expect(section.locator("img")).toHaveCount(1);
  });

  test("desktop: the year and the content swap sides on every other entry", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about");

    const entries = page.locator('[data-section="timeline"] ol > li');
    await expect(entries).toHaveCount(5);

    // The grid placement is the zig-zag: the year alternates between the
    // first and the last track, so the rail runs between them.
    const starts = await entries.evaluateAll((nodes) =>
      nodes.map((node) => {
        const year = node.querySelector("[data-timeline-year]");
        return year ? getComputedStyle(year).gridColumnStart : null;
      }),
    );

    expect(starts).toEqual(["1", "3", "1", "3", "1"]);

    // The rail sits on the row's midpoint, between the two tracks.
    await expect(page.locator("[data-timeline-fill]")).toBeVisible();
  });

  test("desktop: the dots are 11px and the rail scrubs with the scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about");
    await page.waitForTimeout(600);

    const dots = page.locator("[data-timeline-node]");
    const box = await dots.first().boundingBox();
    expect(box).not.toBeNull();
    expect(Math.round(box!.width)).toBe(11);
    expect(Math.round(box!.height)).toBe(11);

    // Above the timeline the rail is empty, but the first dot is already lit:
    // the fill's leading edge starts on it.
    expect(await readFillScale(page)).toBeLessThan(0.05);
    await expect(dots.first()).toHaveAttribute("data-passed", "true");
    await expect(dots.last()).toHaveAttribute("data-passed", "false");

    // Scroll the list's midpoint to the viewport's midline: the fill grows and
    // the dots it has reached light up, without the far ones jumping ahead.
    await scrollToTimeline(page);
    expect(await readFillScale(page)).toBeGreaterThan(0.4);
    await expect(dots.first()).toHaveAttribute("data-passed", "true");
    await expect(dots.last()).toHaveAttribute("data-passed", "false");

    // Reached dots always form a prefix: nothing lights up past a hollow one.
    const states = await dots.evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLElement).dataset.passed),
    );
    const firstHollow = states.indexOf("false");
    if (firstHollow !== -1) {
      expect(states.slice(firstHollow)).toEqual(
        states.slice(firstHollow).map(() => "false"),
      );
    }

    // The capture is uncovered by the shared image reveal once it is reached.
    await expect(
      page.locator('[data-section="timeline"] [data-frame]'),
    ).toHaveAttribute("data-revealed", "true");

    // Back to the top: the fill empties, the first dot stays lit, the rest
    // are hollow again.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(900);
    expect(await readFillScale(page)).toBeLessThan(0.05);
    await expect(dots.first()).toHaveAttribute("data-passed", "true");
    await expect(dots.last()).toHaveAttribute("data-passed", "false");
  });

  test("mobile: the timeline stays inside the viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/about");

    const section = page.locator('[data-section="timeline"]');
    await expect(section).toBeVisible();

    const sectionBox = await section.boundingBox();
    expect(sectionBox).not.toBeNull();
    expect(sectionBox!.x).toBeGreaterThanOrEqual(0);
    expect(sectionBox!.x + sectionBox!.width).toBeLessThanOrEqual(390);

    // The rail is desktop-only; below md the years carry the sequence.
    await expect(page.locator("[data-timeline-fill]")).toBeHidden();
    await expect(page.locator("[data-timeline-node]").first()).toBeHidden();

    const years = page.locator("[data-timeline-year]");
    await expect(years).toHaveCount(5);
    const firstYear = await years.first().boundingBox();
    expect(firstYear!.x).toBeGreaterThanOrEqual(0);
    expect(firstYear!.x + firstYear!.width).toBeLessThanOrEqual(390);
  });

  test("reduced motion: the rail is full and every dot is filled", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");

    const entries = page.locator('[data-section="timeline"] ol > li');
    await expect(entries).toHaveCount(5);

    await expect
      .poll(() => readFillScale(page))
      .toBe(1);

    const dots = page.locator("[data-timeline-node]");
    for (const dot of await dots.all()) {
      await expect(dot).toHaveAttribute("data-passed", "true");
    }
  });
});