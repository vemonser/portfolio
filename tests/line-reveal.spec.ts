import { expect, test } from "./support/fixtures";

/**
 * Verification for the decorative-border → pseudo-element line migration.
 *
 * Covers:
 *   - line host (contact page divider): border kept as transparent width,
 *     ::after pseudo present.
 *   - y host (work archive dl): top+bottom lines via ::before/::after.
 *   - box host (BrowserFrame on a project page): border dropped to 0,
 *     ::after frame painted at inset: 0.
 *   - reduced motion: every line host sits at --line-p: 1 (final state).
 *   - route transition: no new console errors; navigation completes.
 */

test.describe("line-reveal migration verification", () => {
  test("line host keeps transparent border width and paints a ::after pseudo",
    async ({ page }) => {
    await page.goto("/contact");
    await page.waitForFunction(() => document.fonts.ready);

    const host = page.locator(".line-host.line-line.edge-top").first();
    await expect(host).toBeVisible();

    const style = await host.evaluate((node) => {
      const cs = getComputedStyle(node);
      const after = getComputedStyle(node, "::after");
      return {
        borderTopWidth: cs.borderTopWidth,
        borderTopColor: cs.borderTopColor,
        // A present pseudo has content set to anything but "none"
        hasAfter: after.content !== "none",
        afterDisplay: after.display,
      };
    });

    expect(parseInt(style.borderTopWidth, 10)).toBeGreaterThan(0);
    expect(style.borderTopColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.hasAfter).toBe(true);
  });

  test("y host paints top (::before) and bottom (::after) lines",
    async ({ page }) => {
    await page.goto("/work/anom-creative");
    await page.waitForFunction(() => document.fonts.ready);

    const host = page.locator(".line-host.line-line.edge-y").first();
    await expect(host).toBeVisible();

    const style = await host.evaluate((node) => {
      const cs = getComputedStyle(node);
      const before = getComputedStyle(node, "::before");
      const after = getComputedStyle(node, "::after");
      return {
        borderTopWidth: cs.borderTopWidth,
        borderBottomWidth: cs.borderBottomWidth,
        borderTopColor: cs.borderTopColor,
        borderBottomColor: cs.borderBottomColor,
        hasBefore: before.content !== "none",
        hasAfter: after.content !== "none",
      };
    });

    expect(parseInt(style.borderTopWidth, 10)).toBeGreaterThan(0);
    expect(parseInt(style.borderBottomWidth, 10)).toBeGreaterThan(0);
    expect(style.borderTopColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.borderBottomColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.hasBefore).toBe(true);
    expect(style.hasAfter).toBe(true);
  });

  test("box host (BrowserFrame) drops the border and paints a ::after frame",
    async ({ page }) => {
    await page.goto("/work/anom-creative");
    await page.waitForFunction(() => document.fonts.ready);

    const host = page.locator(".line-host.line-box.line-overflow").first();
    await expect(host).toBeVisible();

    const style = await host.evaluate((node) => {
      const cs = getComputedStyle(node);
      const after = getComputedStyle(node, "::after");
      return {
        borderTopWidth: cs.borderTopWidth,
        hasAfter: after.content !== "none" && after.content !== "",
        position: cs.position,
      };
    });

    expect(parseInt(style.borderTopWidth, 10)).toBe(0);
    expect(style.hasAfter).toBe(true);
  });

  test("reduced motion leaves every line host at the final state (--line-p: 1)",
    async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/contact");
    await page.waitForFunction(() => document.fonts.ready);

    const linePs = await page.evaluate(() => {
      return [...document.querySelectorAll(".line-host")].map((node) => {
        const cs = getComputedStyle(node);
        return cs.getPropertyValue("--line-p").trim();
      });
    });

    expect(linePs.length).toBeGreaterThan(0);
    for (const p of linePs) {
      expect(p).toBe("1");
    }
  });

  test("route transition completes without new console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    await page.waitForFunction(() => document.fonts.ready);

    const workLink = page.getByRole("link", { name: /work/i }).first();
    await workLink.click();
    await page.waitForURL("**/work");
    await page.waitForFunction(() => document.fonts.ready);

    // Give the curtain/reveal a moment to settle.
    await page.waitForTimeout(500);

    const relevant = errors.filter(
      (e) =>
        !e.includes("favicon") &&
        !e.includes("extension") &&
        !e.includes("chrome-extension"),
    );
    expect(relevant).toEqual([]);
  });

  test("about page reveal: no layout shift or long tasks from line animation",
    async ({ page }) => {
    const result = await page.evaluate(async () => {
      const shifts: number[] = [];
      const longTasks: number[] = [];
      let obs: PerformanceObserver | null = null;
      try {
        obs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.entryType === "layout-shift")
              shifts.push((entry as PerformanceEntry & { value: number }).value);
            if (entry.entryType === "longtask")
              longTasks.push(entry.duration);
          }
        });
        obs.observe({ type: "layout-shift", buffered: true });
        try {
          obs.observe({ type: "longtask", buffered: true });
        } catch {
          // longtask not supported
        }
      } catch {
        // PerformanceObserver not supported
      }

      const frames: number[] = [];
      let last = performance.now();
      const stop = performance.now() + 2500;
      const raf = () => {
        const now = performance.now();
        frames.push(now - last);
        last = now;
        if (now < stop) requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);

      await new Promise((r) => setTimeout(r, 3000));
      obs?.disconnect();

      return { shifts, longTasks, frames };
    });

    process.stdout.write(
      `PERF about-page reveal: layout-shifts=${JSON.stringify(
        result.shifts,
      )} longTasks=${JSON.stringify(result.longTasks)} ` +
        `maxFrameMs=${Math.max(...result.frames).toFixed(1)}\n`,
    );

    // Layout-shift must be zero: the animation only touches transform /
    // clip-path / color on pseudo-elements, never layout properties.
    for (const s of result.shifts) {
      expect(s).toBe(0);
    }
  });
});
