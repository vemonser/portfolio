import fs from "node:fs/promises";
import path from "node:path";

import type { Page } from "@playwright/test";
import { expect, test } from "./support/fixtures";

const SHOTS = path.resolve(".quality/polish/cursor");
const CURSOR = ".cursor";
const DOT = ".cursor__disc";
const LABEL = ".cursor__label";

async function settle(page: Page, route: string, wait = 1200) {
  await page.goto(route);
  await page.evaluate(() => document.fonts.ready);
  if (route === "/") await page.waitForTimeout(7000);
  await page.waitForTimeout(wait);
}

async function shot(page: Page, name: string) {
  await fs.mkdir(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

async function cursorInfo(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector<HTMLElement>(".cursor");
    const dot = document.querySelector<HTMLElement>(".cursor__disc");
    const label = document.querySelector<HTMLElement>(".cursor__label");
    return {
      state: document.documentElement.dataset.cursorState,
      visible: document.documentElement.dataset.cursorVisible,
      rootOpacity: root ? getComputedStyle(root).opacity : null,
      blend: root ? getComputedStyle(root).mixBlendMode : null,
      dotWidth: dot?.getBoundingClientRect().width ?? 0,
      label: label?.textContent ?? "",
      labelVisibility: label ? getComputedStyle(label).visibility : null,
    };
  });
}

test.describe("cursor system", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("default: a 10px difference dot on the dark hero", async ({ page }) => {
    await settle(page, "/", 1500);
    await page.mouse.move(80, 300);
    await page.waitForTimeout(500);

    const info = await cursorInfo(page);
    expect(info.state).toBe("default");
    expect(info.dotWidth).toBeCloseTo(10, 0);
    expect(info.blend).toBe("difference");
    expect(info.label).toBe("");

    await shot(page, "default");
  });

  test("link: grows to 44px and stays difference", async ({ page }) => {
    await settle(page, "/work");
    const link = page.locator(".site-header__link").first();
    await link.hover();
    await page.waitForTimeout(500);

    const info = await cursorInfo(page);
    expect(info.state).toBe("link");
    expect(info.dotWidth).toBeCloseTo(44, 0);
    expect(info.blend).toBe("difference");
    await shot(page, "link");
  });

  test("view: lime 86px disc with VIEW, only on a project card", async ({
    page,
  }) => {
    await settle(page, "/work");
    const card = page.locator("[data-project]").first();
    await card.hover();
    await page.waitForTimeout(500);

    const info = await cursorInfo(page);
    expect(info.state).toBe("view");
    expect(info.dotWidth).toBeCloseTo(86, 0);
    expect(info.blend).toBe("normal");
    expect(info.label).toBe("VIEW");
    expect(info.labelVisibility).toBe("visible");

    await shot(page, "view");

    const fambam = page.locator('[data-project="fambam"]');
    await fambam.hover();
    await page.waitForTimeout(400);
    expect((await cursorInfo(page)).state).toBe("view");
    await shot(page, "view-fambam");
  });

  test("hide: fades out over the lime CTA and restores the native arrow", async ({
    page,
  }) => {
    await settle(page, "/contact");
    const submit = page.locator('button[type="submit"]');
    await submit.hover();
    await page.waitForTimeout(400);

    const info = await cursorInfo(page);
    expect(info.state).toBe("hide");
    await expect(page.locator(".cursor")).toHaveCSS("opacity", "0");
    await expect(submit).toHaveCSS("cursor", "auto");
    await shot(page, "hide");
  });

  test("text: hides over a field and restores the OS I-beam", async ({
    page,
  }) => {
    await settle(page, "/contact");
    const input = page.locator('input[name="name"]');
    await input.hover();
    await page.waitForTimeout(400);

    const info = await cursorInfo(page);
    expect(info.state).toBe("text");
    await expect(page.locator(".cursor")).toHaveCSS("opacity", "0");
    await expect(input).toHaveCSS("cursor", "text");
    await shot(page, "text");
  });

  test("header pill, round CTA and footer links use link", async ({ page }) => {
    await settle(page, "/work");
    await page.locator(".header-cta").hover();
    await page.waitForTimeout(300);
    const pill = await cursorInfo(page);
    expect(pill.state).toBe("link");
    expect(pill.dotWidth).toBeCloseTo(44, 0);
    await shot(page, "header-pill");

    const round = page
      .locator('[data-section="contact-cta"] a.bg-lime')
      .first();
    await round.scrollIntoViewIfNeeded();
    await round.hover();
    await page.waitForTimeout(400);
    expect((await cursorInfo(page)).state).toBe("link");
    await shot(page, "round-button");

    const footerLink = page.locator("footer a").first();
    await footerLink.scrollIntoViewIfNeeded();
    await footerLink.hover();
    await page.waitForTimeout(300);
    expect((await cursorInfo(page)).state).toBe("link");
    await shot(page, "footer-link");
  });

  test("a stationary pointer re-resolves after a scroll", async ({ page }) => {
    await settle(page, "/work");
    const link = page.locator(".site-header__link").first();
    await link.hover();
    await page.waitForTimeout(300);
    expect((await cursorInfo(page)).state).toBe("link");

    // The header is absolute and scrolls away; the pointer stays put.
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(500);
    expect((await cursorInfo(page)).state).not.toBe("link");
    await shot(page, "after-scroll");
  });


});

test.describe("menu actions", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the close and the socials grow the link cursor", async ({ page }) => {
    await page.goto("/work");
    await page.locator(".menu-trigger").click();
    await expect(page.locator("dialog#site-menu")).toHaveAttribute(
      "data-state",
      "open",
    );

    const close = page.locator(".nav-close");
    await close.hover();
    await page.waitForTimeout(400);
    const closeInfo = await cursorInfo(page);
    expect(closeInfo.state).toBe("link");
    expect(closeInfo.dotWidth).toBeCloseTo(44, 0);
    await shot(page, "menu-close");

    const social = page
      .locator('dialog#site-menu a[target="_blank"]')
      .first();
    await social.hover();
    await page.waitForTimeout(400);
    expect((await cursorInfo(page)).state).toBe("link");
    await shot(page, "menu-social");
  });
});

test.describe("cursor rules", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("touch never mounts it", async ({ page }) => {
    await page.goto("/work");
    await expect(page.locator(CURSOR)).toHaveCount(0);
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("snaps without a scale transition", async ({ page }) => {
    await settle(page, "/work");
    await page.locator(".site-header__link").first().hover();
    await page.waitForTimeout(300);
    expect((await cursorInfo(page)).state).toBe("link");
    await expect(page.locator(DOT)).toHaveCSS("transition-property", "none");
    await shot(page, "reduced");
  });
});