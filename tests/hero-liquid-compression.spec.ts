import type { Page } from "@playwright/test";
import { expect, test } from "./support/fixtures";

const HERO = "#hero";
const CANVAS = `${HERO} canvas.hero-scene`;

async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator(CANVAS)).toBeVisible();
  // The hero loader owns the first ~6s; the composition is only settled after
  // it hands over. Waiting for the real phase keeps these tests off a timer.
  await expect(page.locator("html")).toHaveAttribute(
    "data-hero-phase",
    "done",
    { timeout: 20_000 },
  );
  await page.waitForTimeout(300);
}

test.describe("home hero", () => {
  test("renders one canvas with the three-line headline", async ({ page }) => {
    await ready(page);

    await expect(page.locator(CANVAS)).toHaveCount(1);
    await expect(page.locator(`${HERO} h1`)).toBeVisible();

    const lines = page.locator(".hero-line-block");
    await expect(lines).toHaveCount(3);

    const boxes = await lines.evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return {
          x: rect.x,
          top: rect.top,
          bottom: rect.bottom,
          height: rect.height,
        };
      }),
    );

    // No line touches the next: the block's own leading keeps a gap.
    expect(boxes[1].top).toBeGreaterThanOrEqual(boxes[0].bottom);
    expect(boxes[2].top).toBeGreaterThanOrEqual(boxes[1].bottom);
  });

  test("keeps the note in its own right-hand column", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);

    const line = await page
      .locator('.hero-line-block[data-line="3"] .hero-line')
      .boundingBox();
    const note = await page.locator(".hero-note").boundingBox();
    expect(line).not.toBeNull();
    expect(note).not.toBeNull();

    // A real 48px gutter, never against the last headline word.
    expect(note!.x - (line!.x + line!.width)).toBeGreaterThanOrEqual(48);
    expect(note!.y).toBeGreaterThanOrEqual(line!.y);
    expect(note!.y + note!.height).toBeLessThanOrEqual(900);

    // No first-line indent: every note line starts on the same axis.
    const indent = await page.evaluate(() => {
      const note = document
        .querySelector(".hero-note")!
        .getBoundingClientRect();
      const first = document
        .querySelector(".hero-note__line")!
        .getBoundingClientRect();
      return first.x - note.x;
    });
    expect(Math.abs(indent)).toBeLessThanOrEqual(1);
  });

  test("keeps the header and the scroll cue in the first screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);

    const header = page.locator(".site-header");
    await expect(header).toBeVisible();
    await expect(header).toHaveCSS("opacity", "1");

    const cue = page.locator(".hero-circle");
    await expect(cue).toHaveCount(1);
    const box = await cue.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeLessThanOrEqual(900);
  });

  test("sits the circle cue on the hero's bottom edge", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);

    const cue = page.locator(".hero-circle");
    await expect(cue).toHaveAttribute("aria-label", "Scroll to introduction");

    const box = (await cue.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(900);
    expect(box.x + box.width / 2).toBeGreaterThan(680);
    expect(box.x + box.width / 2).toBeLessThan(760);
  });

  test("scrolls to the intro on click", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);

    const cue = page.locator(".hero-circle");
    await cue.click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          Math.abs(
            Math.round(
              document.getElementById("intro")!.getBoundingClientRect().top,
            ),
          ),
        ),
        { timeout: 3000 },
      )
      .toBeLessThanOrEqual(2);
  });

  test("caps the render scale and pauses off screen", async ({ page }) => {
    await ready(page);

    const scale = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>(
        "#hero canvas.hero-scene",
      );
      if (!canvas) return 0;
      return canvas.width / canvas.clientWidth;
    });
    expect(scale).toBeLessThanOrEqual(2);

    await expect(page.locator(CANVAS)).toHaveAttribute("data-running", "1");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator(CANVAS)).toHaveAttribute("data-running", "0");
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("freezes the scene and hides the trail", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(CANVAS)).toHaveAttribute(
        "data-motion",
        "frozen",
      );
      await expect(page.locator(CANVAS)).toHaveAttribute("data-running", "0");
    });
  });

  test.describe("touch pointer", () => {
    test.use({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });

    test("uses idle noise only, with no custom cursor", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(CANVAS)).toHaveAttribute(
        "data-motion",
        "live",
      );
      await expect(page.locator(".cursor")).toHaveCount(0);
    });
  });
});

test.describe("responsive integrity", () => {
  for (const width of [320, 360, 390, 768, 1024, 1280, 1440, 1920]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(page.locator(CANVAS)).toBeVisible();

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(1);
    });
  }
});