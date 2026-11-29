import { expect, test } from "./support/fixtures";

/**
 * The route transition and the content share one clock. The incoming page must
 * mount parked at 0 (not settled at the previous page's 1) and then rise with
 * the retracting curtain. A controlled clock makes the hand-off deterministic.
 */
test.describe("reveal choreography", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the incoming page is parked, then rises with the curtain", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/");
    await page.clock.runFor(8000);
    await expect(page.locator("html")).toHaveAttribute(
      "data-hero-phase",
      "done",
    );

    await page.locator(".site-header__link", { hasText: "Work" }).first().click();

    // 0.7s: the push has happened (0.5s) but the cover is still up. The new
    // page must be parked at 0, not settled at the previous page's 1.
    await page.clock.runFor(700);
    const parked = await page.evaluate(() => {
      const number = document.querySelector<HTMLElement>(
        ".chapter-open .chapter-label__index",
      );
      return {
        p: Number(document.documentElement.dataset.revealProgress ?? 0),
        indexOpacity: number ? Number(getComputedStyle(number).opacity) : 0,
        curtain: document
          .querySelector(".route-curtain")
          ?.getAttribute("data-active"),
      };
    });

    expect(parked.p).toBe(0);
    expect(parked.indexOpacity).toBe(0);

    // 2.0s later the curtain has detached (cover 1.0 + label-out 0.4 +
    // reveal 1.1). Only then does the gate start the content clock.
    await page.clock.runFor(2000);
    const after = await page.evaluate(() => {
      const number = document.querySelector<HTMLElement>(
        ".chapter-open .chapter-label__index",
      );
      return {
        p: Number(document.documentElement.dataset.revealProgress ?? 0),
        indexOpacity: number ? Number(getComputedStyle(number).opacity) : 0,
        curtain: document
          .querySelector(".route-curtain")
          ?.getAttribute("data-active"),
      };
    });

    expect(after.curtain).toBe("false");
    expect(after.p).toBeGreaterThan(0);
    expect(after.indexOpacity).toBeGreaterThan(0);
  });

  test("the order is number → label → title → lede → media", async ({
    page,
  }) => {
    await page.goto("/work");
    await expect(page.locator(".chapter-label__index")).toBeAttached();

    const delays = await page.evaluate(() => {
      const chapter = document.querySelector(".chapter-label");
      const title = document.querySelector(".chapter-open h1");
      const lede = document.querySelector(".chapter-open p.text-lede");
      const media = document
        .querySelector("[data-media]")
        ?.closest("[data-reveal-delay]");
      return {
        label: chapter
          ?.querySelector(".text-reveal")
          ?.getAttribute("data-reveal-delay"),
        title: title?.getAttribute("data-reveal-delay"),
        lede: lede?.getAttribute("data-reveal-delay"),
        media: media?.getAttribute("data-reveal-delay"),
      };
    });

    expect(delays.label).toBe("80");
    expect(delays.title).toBe("140");
    expect(delays.lede).toBe("220");
    expect(delays.media).toBe("300");
  });

  test("reduced motion keeps the number and the page settled", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/work");
    await expect(page.locator(".chapter-label__index")).toHaveCSS(
      "opacity",
      "1",
    );
    await expect(page.locator(".chapter-label__rule")).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 0, 0)",
    );
  });
});