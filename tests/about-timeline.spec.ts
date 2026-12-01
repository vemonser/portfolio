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
