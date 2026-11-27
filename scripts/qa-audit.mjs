/**
 * Deterministic Phase-0 audit against the live DOM.
 *
 * Reports, per route and width: horizontal overflow, the side gutter in use,
 * the set of font sizes, heading case, chapter/section numbering, the CTA
 * count + size, and the hairline divider colours. Objective criteria only —
 * aesthetic judgment is a separate (visual) pass.
 *
 * Usage: node scripts/qa-audit.mjs [routes] [widths]
 */
import { chromium } from "@playwright/test";

const routes = (
  process.argv[2] ??
  "/,/work,/about,/contact,/work/anom-creative"
).split(",");
const widths = (process.argv[3] ?? "1440,390").split(",").map(Number);
const PORT = Number(process.env.PORT ?? 3000);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const report = {};

for (const route of routes) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: width <= 430 ? 844 : 900 });
    await page.goto(`http://localhost:${PORT}${route}`, {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);

    const data = await page.evaluate(() => {
      const px = (v) => Math.round(parseFloat(v) * 100) / 100;
      const root = document.documentElement;

      // Horizontal overflow + offenders.
      const vw = window.innerWidth;
      const offenders = [];
      for (const el of document.querySelectorAll("body *")) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > vw + 1 || r.left < -1) {
          offenders.push({
            tag: el.tagName.toLowerCase(),
            cls: (el.className || "").toString().slice(0, 60),
            left: Math.round(r.left),
            right: Math.round(r.right),
          });
        }
      }

      // Gutter: the page shell's inline padding.
      const shell = document.querySelector(".page-shell");
      const gutter = shell
        ? {
            left: getComputedStyle(shell).paddingLeft,
            right: getComputedStyle(shell).paddingRight,
          }
        : null;

      // Font sizes in use (visible text-bearing elements).
      const sizes = {};
      for (const el of document.querySelectorAll("body *")) {
        if (el.children.length > 0) continue; // leaf text only
        const text = (el.textContent || "").trim();
        if (!text) continue;
        const fs = getComputedStyle(el).fontSize;
        sizes[fs] = (sizes[fs] || 0) + 1;
      }

      // Headings.
      const headings = [...document.querySelectorAll("h1,h2")].map((h) => ({
        tag: h.tagName.toLowerCase(),
        transform: getComputedStyle(h).textTransform,
        text: (h.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48),
      }));

      // Chapter / section numbering.
      const chapters = [...document.querySelectorAll(".chapter-label")].map(
        (c) => (c.textContent || "").trim().replace(/\s+/g, " "),
      );

      // CTA: lime round buttons.
      const ctas = [...document.querySelectorAll(".bg-lime.rounded-full")]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { w: Math.round(r.width), h: Math.round(r.height) };
        });

      // Hairline divider colours (top borders in use).
      const lines = {};
      for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        const w = parseFloat(cs.borderTopWidth);
        if (w > 0 && w <= 1.5) {
          const c = cs.borderTopColor;
          lines[c] = (lines[c] || 0) + 1;
        }
      }

      return {
        scrollW: root.scrollWidth,
        clientW: root.clientWidth,
        hOverflow: root.scrollWidth > root.clientWidth + 1,
        offenders: offenders.slice(0, 12),
        gutter,
        sizes,
        headings,
        chapters,
        ctas,
        lines,
      };
    });

    report[`${route} @${width}`] = data;
  }
}

console.log(JSON.stringify(report, null, 2));
await browser.close();