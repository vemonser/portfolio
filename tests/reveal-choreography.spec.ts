import { expect, test } from "./support/fixtures";

/**
 * The route transition and the content share one clock. These tests pin the
 * hand-off: the chapter number is already moving while the curtain is still
 * painted, and the title/lede/media follow in order.
 */
test.describe("reveal choreography", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the chapter number moves with the curtain, not after it", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute(
      "data-hero-phase",
      "done",
      { timeout: 20_000 },
    );

    await page.locator(".site-header__link", { hasText: "Work" }).first().click();
    await page.waitForFunction(
      () =>
        document
          .querySelector(".route-curtain")
          ?.getAttribute("data-exiting") === "true",
    );

    const samples: Array<{
      p: number;
      curtain: string | null;
      indexOpacity: number;
      titleTransform: string;
    }> = [];
    for (let i = 0; i < 10; i += 1) {
      await page.waitForTimeout(70);
      samples.push(
        await page.evaluate(() => {
          const index = document.querySelector<HTMLElement>(
            ".chapter-label__index",
          );
          const title = document.querySelector<HTMLElement>(
            ".chapter-open h1 .tr-word",
          );
          return {
            p: Number(document.documentElement.dataset.revealProgress ?? 0),
            curtain:
              document
                .querySelector(".route-curtain")
                ?.getAttribute("data-active") ?? null,
            indexOpacity: index ? Number(getComputedStyle(index).opacity) : 0,
            titleTransform: title
              ? getComputedStyle(title).transform
              : "none",
          };
        }),
      );
    }

    // The number is already visible while the curtain is still painted.
    expect(
      samples.some(
        (sample) => sample.curtain === "true" && sample.indexOpacity > 0,
      ),
    ).toBe(true);
    // The clock advanced with the curtain, not after a 200ms hold.
    expect(samples[0].p).toBeLessThan(0.2);
    expect(samples.at(-1)!.p).toBeGreaterThan(0.5);
    // The title is a later window in the same clock.
    expect(samples.at(-1)!.titleTransform).not.toBe("none");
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