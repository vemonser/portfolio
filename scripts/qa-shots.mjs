/**
 * QA captures for the polish pass.
 *
 * Full-page screenshots at 1440 and 390 of every review surface, with the
 * custom cursor, back-to-top and the Next.js dev indicator hidden so they do
 * not read as stray dots. The grain plate is kept (it is part of the look).
 *
 * Usage: node scripts/qa-shots.mjs <outDir> [routes] [widths]
 *   routes: comma-separated paths (default: the review surfaces)
 *   widths: comma-separated, e.g. "1440,390"
 *
 * Runs against a dev/start server already listening on PORT (default 3000).
 */
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const out = process.argv[2] ?? ".quality/polish/shots";
const routes = (
  process.argv[3] ??
  "/,/work,/about,/contact,/work/anom-creative,/work/fambam,/work/advrt,/work/al-ghaith"
).split(",");
const widths = (process.argv[4] ?? "1440,390").split(",").map(Number);
const PORT = Number(process.env.PORT ?? 3000);

const HIDE = `
  .cursor-layer, .back-to-top, nextjs-portal, [data-nextjs-toast] { display: none !important; }
  html, body { cursor: auto !important; }
`;

await fs.mkdir(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

for (const route of routes) {
  for (const width of widths) {
    const height = width <= 430 ? 844 : 900;
    await page.setViewportSize({ width, height });
    await page.goto(`http://localhost:${PORT}${route}`, {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => document.fonts.ready);
    // Home runs the loader + hero intro; give it longer to settle.
    await page.waitForTimeout(route === "/" ? 3600 : 2200);
    await page.addStyleTag({ content: HIDE });

    const slug =
      route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");
    await page.screenshot({
      path: path.join(out, `${slug}-${width}.png`),
      fullPage: true,
    });
    console.log(`· ${slug}-${width}.png`);
  }
}

await browser.close();