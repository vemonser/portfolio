import { test as rawTest, expect } from "@playwright/test";

import { test } from "./support/fixtures";

/**
 * The reveal gate. Every entrance animation waits for the page loader and the
 * route curtain, then holds for a beat so the empty space registers. These
 * tests read the real timing out of the page rather than asserting a class
 * name, because the contract is about order, not markup.
 */
rawTest.describe("reveal gate", () => {
  rawTest("text waits for the loader, then rises after the hold", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      type Mark = {
        type: "loader" | "prepared" | "revealed";
        at: number;
        value?: string;
      };
      const log: Mark[] = [];
      (window as unknown as { __revealLog: Mark[] }).__revealLog = log;

      let lastLoader: string | undefined;
      let lastPrepared = false;
      let lastRevealed = false;

      const read = () => {
        const loader = document.documentElement?.dataset.pageLoader;
        const title = document.querySelector("h1");

        if (loader && loader !== lastLoader) {
          lastLoader = loader;
          log.push({ type: "loader", at: performance.now(), value: loader });
        }

        const prepared = title?.getAttribute("data-prepared") === "true";
        if (prepared && !lastPrepared) {
          lastPrepared = true;
          log.push({ type: "prepared", at: performance.now() });
        }

        const revealed = title?.getAttribute("data-revealed") === "true";
        if (revealed && !lastRevealed) {
          lastRevealed = true;
          log.push({ type: "revealed", at: performance.now() });
        }
      };

      new MutationObserver(read).observe(document, {
        attributes: true,
        subtree: true,
        attributeFilter: ["data-page-loader", "data-prepared", "data-revealed"],
      });
      read();

      // Sample the first word's translateY every frame. The block is split and
      // parked (yPercent 110) at mount, under the loader, and only starts
      // moving once the shared reveal clock leaves 0 after the loader is gone.
      const samples: Array<{ t: number; loader: string | null; ty: number }> =
        [];
      const firstMoveHolder: { at: number | null } = { at: null };
      let parkedTy: number | null = null;
      const sample = () => {
        const word = document.querySelector<HTMLElement>(".tr-word");
        if (!word) {
          requestAnimationFrame(sample);
          return;
        }
        const m = new DOMMatrix(getComputedStyle(word).transform);
        const ty = m.m42;
        if (parkedTy === null) parkedTy = ty;
        const loader = document.documentElement?.dataset.pageLoader;
        if (firstMoveHolder.at === null && Math.abs(ty - parkedTy) > 1) {
          firstMoveHolder.at = performance.now();
        }
        samples.push({ t: performance.now(), loader: loader ?? null, ty });
        if (firstMoveHolder.at === null) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);

      (window as unknown as {
        __revealLog: Mark[];
        __revealSamples: typeof samples;
        __firstMoveAt: { at: number | null };
      }).__revealLog = log;
      (window as unknown as { __revealSamples: typeof samples }).__revealSamples =
        samples;
      (window as unknown as { __firstMoveAt: { at: number | null } }).__firstMoveAt =
        firstMoveHolder;
    });

    await page.goto("/work");

    const title = page.locator("h1").first();

    // While the loader is up the word is already split and parked one line
    // below its mask. The mask is a real block, so the text is clipped by
    // geometry — not by opacity.
    const word = title.locator(".tr-word").first();
    const mask = title.locator(".tr-word-mask").first();
    await expect(word).toHaveCount(1);
    expect(
      await mask.evaluate((el) => getComputedStyle(el).display),
    ).toBe("inline-block");
    expect(
      await word.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42),
    ).toBeGreaterThan(40);
    expect(await title.evaluate((el) => getComputedStyle(el).opacity)).toBe(
      "1",
    );

    await expect(title).toHaveAttribute("data-revealed", "true", {
      timeout: 20_000,
    });

    const data = await page.evaluate(() => ({
      log: (window as unknown as {
        __revealLog: Array<{ type: string; at: number; value?: string }>;
      }).__revealLog,
      samples: (window as unknown as {
        __revealSamples: Array<{ t: number; loader: string | null; ty: number }>;
      }).__revealSamples,
      firstMoveAt: (window as unknown as { __firstMoveAt: { at: number | null } })
        .__firstMoveAt.at,
    }));

    const loaderDone = data.log.findLast(
      (entry) => entry.type === "loader" && entry.value === "done",
    );
    const prepared = data.log.findLast((entry) => entry.type === "prepared");
    const revealed = data.log.findLast((entry) => entry.type === "revealed");

    expect(loaderDone, "the loader must finish").toBeTruthy();
    expect(prepared, "the block must be prepared").toBeTruthy();
    expect(revealed, "the block must reveal").toBeTruthy();
    const firstMove = data.firstMoveAt!;
    expect(firstMove, "the first unit must leave its parked value").toBeTruthy();

    // The block stays parked while the loader is up: every sample taken while
    // html[data-page-loader] === "run" sits at the parked translateY, so no
    // unsplit / risen block ever paints over the plate while the loader runs.
    const parkedTy = data.samples[0]?.ty ?? 0;
    expect(
      data.samples.every(
        (s) => s.loader !== "run" || Math.abs(s.ty - parkedTy) < 1,
      ),
    ).toBe(true);

    // The first unit starts moving only once the shared clock leaves 0 after
    // the loader is gone.
    expect(firstMove).toBeGreaterThanOrEqual(loaderDone!.at);

    // The rise completes well after it starts.
    expect(revealed!.at - firstMove).toBeGreaterThan(600);
  });

  rawTest("the gate reopens for a route change", async ({ page }) => {
    await page.goto("/work");
    await expect(page.locator("h1").first()).toHaveAttribute(
      "data-revealed",
      "true",
      { timeout: 20_000 },
    );

    // A client navigation mounts a new document under the curtain. The new
    // title must stay parked while the curtain is up and reveal only after it
    // leaves.
    await page.getByRole("link", { name: "About" }).first().click();
    await expect(page).toHaveURL(/\/about$/);

    const curtain = page.locator(".route-curtain");
    const title = page.locator("h1").first();

    await expect(curtain).toHaveAttribute("data-active", "true");
    await expect(title).not.toHaveAttribute("data-revealed", "true");

    await expect(title).toHaveAttribute("data-revealed", "true", {
      timeout: 20_000,
    });
    expect(await curtain.getAttribute("data-active")).not.toBe("true");
  });
});

test.describe("text reveal", () => {
  test("reveals prose blocks after the fold", async ({ page }) => {
    await page.goto("/blog/calm-motion");

    const article = page.locator(".prose-blog");
    await expect(article).toHaveAttribute("data-reveal", "ready");

    // Prose lines are blocks inside block masks, so the clip is geometric.
    const firstMask = article.locator("p .tr-line-mask").first();
    const firstLine = article.locator("p .tr-line").first();
    await expect(firstLine).toHaveCount(1);
    expect(
      await firstMask.evaluate((el) => getComputedStyle(el).display),
    ).toBe("block");
    expect(
      await firstMask.evaluate((el) => getComputedStyle(el).overflow),
    ).toBe("clip");

    // The first paragraph is above the fold and reveals without scrolling.
    const first = article.locator("p").first();
    await expect(first).toHaveAttribute("data-revealed", "true", {
      timeout: 15_000,
    });
    await expect(first).toHaveCSS("opacity", "1");

    // A paragraph near the end stays parked until the reader reaches it.
    const last = article.locator("p").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveAttribute("data-revealed", "true", {
      timeout: 15_000,
    });
  });

  test("no-JS visitors see the copy", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const baseURL = process.env.PORT ?? 3000;

    await page.goto(`http://localhost:${baseURL}/work`);

    const title = page.locator("h1").first();
    await expect(title).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-overlay]").first()).toBeHidden();
    await expect(page.locator(".route-curtain")).toBeHidden();

    await context.close();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("everything is visible with no cover and no masks", async ({ page }) => {
    await page.goto("/work");

    const title = page.locator("h1").first();
    await expect(title).toHaveCSS("opacity", "1");
    await expect(title.locator(".tr-line, .tr-word")).toHaveCount(0);
    await expect(page.locator("[data-overlay]").first()).toBeHidden();
  });
});
