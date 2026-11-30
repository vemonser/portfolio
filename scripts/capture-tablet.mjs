#!/usr/bin/env node
/**
 * Capture a tablet (iPad, 820x1180 @2x) still for a project.
 * Usage: node scripts/capture-tablet.mjs <slug> <url>
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";
import sharp from "sharp";

const [slug, url] = process.argv.slice(2);
if (!slug || !url) {
  console.error("Usage: node scripts/capture-tablet.mjs <slug> <url>");
  process.exit(1);
}

const TABLET = { width: 820, height: 1180 };
const PUBLIC_ROOT = path.resolve("public", "work");

async function settle(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(1200);
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(70);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
}

async function main() {
  const browser = await chromium.launch();
  const outDir = path.join(PUBLIC_ROOT, slug);
  await mkdir(outDir, { recursive: true });

  const context = await browser.newContext({
    viewport: TABLET,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await settle(page);
  const png = await page.screenshot({ type: "png" });
  await sharp(png).webp({ quality: 92, effort: 6 }).toFile(`${outDir}/tablet.webp`);
  await browser.close();
  console.log(`→ ${slug} · tablet.webp`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});