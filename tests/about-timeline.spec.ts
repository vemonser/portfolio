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

    // Project entries carry the real capture, framed rather than floating.
    await expect(first.locator("img")).toHaveAttribute(
      "alt",
      "Anom Creative — homepage",
    );
  });

  test("desktop: the year and the content swap sides on every other entry", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about");

    const entries = page.locator('[data-section="timeline"] ol > li');
    await expect(entries).toHaveCount(2);

    // The grid placement is the zig-zag: entry 0 puts the year in the first
    // track, entry 1 in the last, so the rail runs between them.
    const starts = await entries.evaluateAll((nodes) =>
      nodes.map((node) => {
        const year = node.querySelector("[data-timeline-year]");
        return year ? getComputedStyle(year).gridColumnStart : null;
      }),
    );

    expect(starts).toEqual(["1", "3"]);

    // The rail sits on the row's midpoint, between the two tracks.
    const rail = page.locator("[data-timeline-rail]");
    await expect(rail).toHaveCount(1);
    await expect(rail).toBeVisible();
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
    await expect(page.locator("[data-timeline-rail]")).toBeHidden();
    await expect(page.locator("[data-timeline-node]").first()).toBeHidden();

    const years = page.locator("[data-timeline-year]");
    await expect(years).toHaveCount(2);
    const firstYear = await years.first().boundingBox();
    expect(firstYear!.x).toBeGreaterThanOrEqual(0);
    expect(firstYear!.x + firstYear!.width).toBeLessThanOrEqual(390);
  });

  test("reduced motion: the rail shows its final state", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");

    await expect(page.locator('[data-section="timeline"] ol > li')).toHaveCount(
      2,
    );

    const rail = page.locator("[data-timeline-rail]");
    // Line sets the property during hydration, so poll rather than read once.
    await expect
      .poll(() =>
        rail.evaluate((element) =>
          (element as HTMLElement).style.getPropertyValue("--line-p"),
        ),
      )
      .toBe("1");
  });
});
