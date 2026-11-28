/**
 * Design-reference captures.
 *
 * High-DPI (deviceScaleFactor 2) screenshots of the interactive states:
 * project-card hover (scale + crossfade + VIEW cursor), header link/pill hover,
 * lime CTA hover, next-project hover — plus full-page desktop and mobile.
 *
 * Saved as WebP q95 under design-reference/.
 *
 * Usage: node scripts/design-reference.mjs
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs/promises";

const OUT = "design-reference";
const BASE = `http://localhost:${process.env.PORT ?? 3000}`;
const CHROME_HIDE = "nextjs-portal,[data-nextjs-toast]{display:none!important}";
await fs.mkdir(OUT, { recursive: true });

const browser = await chromium.launch();

async function savePng(buf, name) {
  await sharp(buf).webp({ quality: 95 }).toFile(`${OUT}/${name}.webp`);
  console.log(`· ${name}.webp`);
}

async function waitLoader(page) {
  await page
    .waitForFunction(
      () =>
        ["done", "skip"].includes(
          document.documentElement.dataset.pageLoader ?? "",
        ),
      null,
      { timeout: 15_000 },
    )
    .catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.addStyleTag({ content: CHROME_HIDE });
}

async function scrollTo(page, selector) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const y = window.scrollY + r.top - (window.innerHeight - r.height) / 2;
    window.scrollTo(0, Math.max(0, y));
  }, selector);
  await page.waitForTimeout(700);
}

async function hover(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(950);
}

async function setCursorVisible(page, visible) {
  await page.evaluate((v) => {
    const layer = document.querySelector(".cursor-layer");
    if (layer) layer.style.display = v ? "" : "none";
  }, visible);
}

async function viewportShot(page, selector, name, hideCursor = false) {
  await scrollTo(page, selector);
  await setCursorVisible(page, true);
  await hover(page, selector);
  if (hideCursor) await setCursorVisible(page, false);
  await savePng(await page.screenshot({ type: "png" }), name);
}

async function fullPage(page, name) {
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.7);
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 300));
  });
  await savePng(await page.screenshot({ type: "png", fullPage: true }), name);
}

// ---------- Desktop ----------
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const d = await desktop.newPage();

await d.goto(`${BASE}/`, { waitUntil: "networkidle" });
await waitLoader(d);
await fullPage(d, "desktop-home-full");

await viewportShot(d, '[data-project="anom-creative"]', "desktop-card-hover-anom");
await viewportShot(d, '[data-project="fambam"]', "desktop-card-hover-fambam");
await viewportShot(d, '[data-section="contact-cta"] .bg-lime.rounded-full', "desktop-cta-hover");
await viewportShot(d, ".header-cta", "desktop-header-contact-hover", true);
await viewportShot(d, ".site-header__link", "desktop-header-nav-hover", true);

await d.goto(`${BASE}/work`, { waitUntil: "networkidle" });
await waitLoader(d);
await fullPage(d, "desktop-work-full");
await viewportShot(d, '[data-project="advrt"]', "desktop-work-card-hover");

await d.goto(`${BASE}/work/anom-creative`, { waitUntil: "networkidle" });
await waitLoader(d);
await viewportShot(d, "[data-next-project]", "desktop-next-project-hover");

await desktop.close();

// ---------- Mobile ----------
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const m = await mobile.newPage();

await m.goto(`${BASE}/`, { waitUntil: "networkidle" });
await waitLoader(m);
await fullPage(m, "mobile-home-full");

await m.goto(`${BASE}/work`, { waitUntil: "networkidle" });
await waitLoader(m);
await fullPage(m, "mobile-work-full");

await m.goto(`${BASE}/contact`, { waitUntil: "networkidle" });
await waitLoader(m);
await fullPage(m, "mobile-contact-full");

await mobile.close();
await browser.close();
console.log("done →", OUT);