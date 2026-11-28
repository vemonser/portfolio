/**
 * QA captures for the polish pass.
 *
 * Full-page screenshots at 1440 and 390 of every review surface, with the
 * custom cursor, back-to-top and the Next.js dev indicator hidden. Scrolls the
 * page through once first so IntersectionObserver reveals fire, then returns to
 * the top before the full-page shot.
 *
 * Usage: node scripts/qa-shots.mjs <outDir> [routes] [widths]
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

async function settle() {
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Walk the page so every scroll-triggered reveal has fired.
    const step = Math.round(window.innerHeight * 0.7);
    const height = document.documentElement.scrollHeight;
    for (let y = 0; y < height; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 350));
  });
}

for (const route of routes) {
  for (const width of widths) {
    const height = width <= 430 ? 844 : 900;
    await page.setViewportSize({ width, height });
    await page.goto(`http://localhost:${PORT}${route}`, {
      waitUntil: "networkidle",
    });
    await page
      .waitForFunction(
        () =>
          document.documentElement.dataset.pageLoader === "done" ||
          document.documentElement.dataset.pageLoader === "skip",
        null,
        { timeout: 12_000 },
      )
      .catch(() => {});
    await page.waitForTimeout(route === "/" ? 1200 : 600);
    await settle();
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