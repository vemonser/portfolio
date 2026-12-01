/**
 * Deterministic project thumbnails and card hover frames.
 *
 * Captures each live site at 1440×900 with deviceScaleFactor 2, waits for the
 * real intro/overlay to go (not just a timer), freezes a video on a chosen
 * frame where needed, and writes a 16:10 WebP plus a tiny blur data URL. The
 * same pass writes the project's card hover frame at an explicit
 * `previewOffset` and builds one contact sheet with both rows.
 *
 * A `<slug>.manual.(webp|png|jpg)` beside the output always wins.
 *
 * Run: pnpm capture:thumbs
 *      pnpm capture:thumbs -- --only anom-creative
 */
import { chromium, type Browser, type Page } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

import { projects } from "../src/content/projects/projects.ts";
import {
  DEFAULT_EXTRA_DELAY,
  thumbnailOverrides,
} from "./thumbnails.config.ts";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public/projects");
const WORK_DIR = path.join(ROOT, "public/work");
/** Hand-made images win over any capture. `<slug>.<ext>` inside this dir. */
const OVERRIDES_DIR = path.join(ROOT, "public/thumbnails/overrides");
const GENERATED = path.join(
  ROOT,
  "src/content/projects/thumbnails.generated.ts",
);
const MANIFEST = path.join(OUT_DIR, "manifest.json");
const VIEWPORT = { width: 1440, height: 900 };
const MANUAL_EXTENSIONS = ["webp", "png", "jpg", "jpeg"] as const;

const HIDE_CSS = `
  html { scroll-behavior: auto !important; }
  * { cursor: auto !important; }
  [class*="cookie" i], [id*="cookie" i],
  [class*="consent" i], [id*="consent" i],
  #onetrust-banner-sdk, #CybotCookiebotDialog, .cc-window,
  [class*="intercom" i], [id*="intercom" i],
  nextjs-portal, [data-nextjs-toast] {
    display: none !important;
    visibility: hidden !important;
  }
`;

/*
 * Applied only after the intro/overlay has detached, so a preloader that fades
 * out on `transitionend` is never trapped on screen. From this point the frame
 * is frozen: no marquee can be caught mid-word and no reveal can be half-painted.
 */
const MOTION_CSS = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
`;

type Thumb = { slug: string; src: string; blurDataURL: string };

const onlyArg = process.argv.find((arg) => arg.startsWith("--only="));
// A bare positional slug also works: `pnpm capture:thumbs al-ghaith`.
const positional = process.argv
  .slice(2)
  .find((arg) => !arg.startsWith("-") && !arg.includes("="));
const only = onlyArg?.split("=")[1] ?? positional;
const selected = only
  ? projects.filter((project) => project.slug === only)
  : projects;

if (only && selected.length === 0) {
  throw new Error(
    `Unknown project slug "${only}". Known: ${projects
      .map((project) => project.slug)
      .join(", ")}`,
  );
}

async function manualPath(slug: string): Promise<string | null> {
  // Hand-made override first (public/thumbnails/overrides/<slug>.*), then the
  // legacy public/projects/<slug>.manual.* convention.
  const dirs = [OVERRIDES_DIR, OUT_DIR];
  for (const dir of dirs) {
    for (const extension of MANUAL_EXTENSIONS) {
      const name =
        dir === OVERRIDES_DIR
          ? `${slug}.${extension}`
          : `${slug}.manual.${extension}`;
      const candidate = path.join(dir, name);
      try {
        await fs.access(candidate);
        return candidate;
      } catch {
        // next extension
      }
    }
  }
  return null;
}

/** True when an element is detached, display:none, invisible or transparent. */
function goneExpression(selector: string) {
  return (sel: string) => {
    const elements = [...document.querySelectorAll(sel)];
    if (elements.length === 0) return true;
    return elements.every((element) => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number(style.opacity) === 0 ||
        (box.width === 0 && box.height === 0)
      );
    });
  };
}

async function waitForGone(page: Page, selector: string) {
  await page
    .waitForFunction(goneExpression(selector), selector, { timeout: 30_000 })
    .catch(() => {});
}

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;

    // Some marketing sites keep an image request open forever. The capture is
    // still valid without it, so wait at most 10s for the decode batch.
    await Promise.race([
      Promise.all(
        [...document.images].map((image) => {
          if (image.complete && image.naturalWidth > 0) {
            return image.decode().catch(() => {});
          }
          return new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          });
        }),
      ),
      new Promise((resolve) => setTimeout(resolve, 10_000)),
    ]);
  });
}

async function nextFrames(page: Page, count = 2) {
  await page.evaluate(
    (frames) =>
      new Promise<void>((resolve) => {
        let left = frames;
        const tick = () => {
          left -= 1;
          if (left <= 0) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    count,
  );
}

async function scrollTo(page: Page, y: number) {
  await page.evaluate((value) => window.scrollTo(0, value), y);
  await nextFrames(page);
}

/** Walk the page once so lazy media loads and scroll reveals fire. */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((value) => window.scrollTo(0, value), y);
    await page.waitForTimeout(90);
  }
  await scrollTo(page, 0);
  await page.waitForTimeout(300);
}

/**
 * Pause the largest visible video (or the configured one) on a chosen frame
 * and wait for the seek to paint. A paused frame cannot be motion-blurred.
 */
async function freezeVideo(
  page: Page,
  video: { selector?: string; time: number },
) {
  const result = await page.evaluate(async ({ selector, time }) => {
    const candidates = (selector
      ? [...document.querySelectorAll(selector)]
      : [...document.querySelectorAll("video")]) as HTMLVideoElement[];
    const element = candidates
      .filter((candidate) => {
        const box = candidate.getBoundingClientRect();
        return (
          box.width > 200 &&
          box.height > 100 &&
          box.bottom > 0 &&
          box.top < window.innerHeight
        );
      })
      .sort((a, b) => {
        const boxA = a.getBoundingClientRect();
        const boxB = b.getBoundingClientRect();
        return boxB.width * boxB.height - boxA.width * boxA.height;
      })[0];

    if (!element) return { ok: false, reason: "no visible video" };

    element.pause();
    if (element.readyState < 1) {
      await new Promise<void>((resolve) => {
        const done = () => {
          element.removeEventListener("loadedmetadata", done);
          resolve();
        };
        element.addEventListener("loadedmetadata", done);
        setTimeout(done, 5_000);
      });
    }

    const duration = Number.isFinite(element.duration)
      ? element.duration
      : time;
    const target = Math.min(
      Math.max(0, time),
      Math.max(0, duration - 0.05),
    );

    if (Math.abs(element.currentTime - target) > 0.01) {
      await new Promise<void>((resolve) => {
        const done = () => {
          element.removeEventListener("seeked", done);
          resolve();
        };
        element.addEventListener("seeked", done);
        element.currentTime = target;
        setTimeout(done, 5_000);
      });
    }

    // Headless Chromium does not repaint a *paused* <video> after a seek: the
    // compositor keeps showing the poster/first frame, which is the usual cause
    // of a soft or wrong capture. Nudge the element through a short play/pause
    // cycle so the sought frame is actually painted before the screenshot.
    element.play().catch(() => {});
    await new Promise<void>((resolve) => setTimeout(resolve, 300));
    element.pause();

    // Wait until the browser has actually painted the sought frame, not just
    // that `currentTime` changed.
    const frameReady = element as HTMLVideoElement & {
      requestVideoFrameCallback?: (callback: () => void) => number;
    };
    if (typeof frameReady.requestVideoFrameCallback === "function") {
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        frameReady.requestVideoFrameCallback!(done);
        setTimeout(done, 1_000);
      });
    }

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    return {
      ok: true,
      currentTime: element.currentTime,
      paused: element.paused,
    };
  }, video);

  if (!result.ok) throw new Error(`video: ${result.reason}`);

  // A paused video still needs one paint before the screenshot.
  await page.waitForTimeout(120);
  return result;
}

type Crop = { left: number; top: number; width: number; height: number };

/** Element box in CSS pixels; converted to screenshot pixels by the caller. */
async function screenshotCrop(page: Page, selector: string): Promise<Crop> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`cropToSelector: ${selector} has no box`);

  return { left: box.x, top: box.y, width: box.width, height: box.height };
}

async function toThumb(buffer: Buffer, crop?: Crop) {
  let image = sharp(buffer);

  if (crop) {
    image = image.extract({
      left: Math.round(crop.left),
      top: Math.round(crop.top),
      width: Math.round(crop.width),
      height: Math.round(crop.height),
    });
  }

  const webp = await image
    .resize(VIEWPORT.width, VIEWPORT.height, {
      fit: "cover",
      position: "top",
    })
    .webp({ quality: 85 })
    .toBuffer();

  const blur = await sharp(webp)
    .resize(24, 15, { fit: "cover" })
    .blur(1.1)
    .webp({ quality: 20 })
    .toBuffer();

  return {
    webp,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
  };
}

async function toHover(buffer: Buffer) {
  return sharp(buffer)
    .resize(VIEWPORT.width * 2, VIEWPORT.height * 2, {
      fit: "cover",
      position: "top",
    })
    .webp({ quality: 85 })
    .toBuffer();
}

function hoverPath(project: (typeof projects)[number]) {
  if (!project.imageHover) return null;
  return path.join(ROOT, "public", project.imageHover.replace(/^\//, ""));
}

async function preparePage(
  page: Page,
  override: (typeof thumbnailOverrides)[string],
) {
  await page.addStyleTag({ content: HIDE_CSS });
  if (override.css) await page.addStyleTag({ content: override.css });

  if (override.click) {
    await page
      .locator(override.click)
      .first()
      .click({ timeout: 5_000 })
      .catch(() => {});
  }

  if (override.waitForSelector) {
    await page
      .waitForSelector(override.waitForSelector, { timeout: 30_000 })
      .catch(() => {});
  }
  if (override.waitForGone) await waitForGone(page, override.waitForGone);

  await settle(page);

  // Freeze motion only now: an overlay that leaves on `transitionend` has
  // already gone, so killing transitions cannot strand it on screen.
  await page.addStyleTag({ content: MOTION_CSS });

  if (override.video) await freezeVideo(page, override.video);

  if (override.scrollY) {
    // A scrolled shot may land on lazy media: walk the page once so those
    // images start loading, let them decode, then settle on the target.
    await scrollThrough(page);
    await settle(page);
    await scrollTo(page, override.scrollY);
  } else {
    await scrollTo(page, 0);
  }

  await nextFrames(page);
  await page.waitForTimeout(override.extraDelay ?? DEFAULT_EXTRA_DELAY);
}

async function capture(
  browser: Browser,
  project: (typeof projects)[number],
): Promise<Thumb> {
  if (!project.url) throw new Error(`${project.slug}: no live URL`);

  const override = thumbnailOverrides[project.slug] ?? {};
  const manual = await manualPath(project.slug);

  if (manual) {
    console.log(`· ${project.slug}: manual override ${path.basename(manual)}`);
    const { webp, blurDataURL } = await toThumb(await fs.readFile(manual));
    await fs.writeFile(path.join(OUT_DIR, `${project.slug}.webp`), webp);
    return {
      slug: project.slug,
      src: `/projects/${project.slug}.webp`,
      blurDataURL,
    };
  }

  console.log(`· ${project.slug}: ${project.url}`);
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    locale: "en-US",
    timezoneId: "Africa/Cairo",
  });
  const page = await context.newPage();

  try {
    await page.goto(project.url, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page
      .waitForLoadState("networkidle", { timeout: 20_000 })
      .catch(() => {});

    await preparePage(page, override);

    const box = override.cropToSelector
      ? await screenshotCrop(page, override.cropToSelector)
      : undefined;

    const buffer = await page.screenshot({ type: "png", timeout: 30_000 });
    const meta = await sharp(buffer).metadata();
    const scaleX = (meta.width ?? VIEWPORT.width * 2) / VIEWPORT.width;
    const scaleY = (meta.height ?? VIEWPORT.height * 2) / VIEWPORT.height;

    const crop: Crop | undefined = box
      ? {
          left: box.left * scaleX,
          top: box.top * scaleY,
          width: box.width * scaleX,
          height: box.height * scaleY,
        }
      : override.crop
        ? {
            left: override.crop.left * (meta.width ?? VIEWPORT.width * 2),
            top: override.crop.top * (meta.height ?? VIEWPORT.height * 2),
            width: override.crop.width * (meta.width ?? VIEWPORT.width * 2),
            height: override.crop.height * (meta.height ?? VIEWPORT.height * 2),
          }
        : undefined;

    const { webp, blurDataURL } = await toThumb(buffer, crop);
    await fs.writeFile(path.join(OUT_DIR, `${project.slug}.webp`), webp);

    // Hover frame: an explicit scroll offset, never an arbitrary fraction.
    const target = hoverPath(project);
    if (target) {
      await fs.mkdir(path.dirname(target), { recursive: true });

      if (override.previewOffset == null) {
        // No clean section: keep the same image so the crossfade is a no-op
        // and the card falls back to the scale-only hover.
        await fs.writeFile(target, await toHover(buffer));
        console.log(`  hover: scale only`);
      } else {
        await scrollThrough(page);
        await scrollTo(page, override.previewOffset);
        await settle(page);
        await nextFrames(page);
        await page.waitForTimeout(override.extraDelay ?? DEFAULT_EXTRA_DELAY);

        const hover = await page.screenshot({
          type: "png",
          timeout: 30_000,
        });
        await fs.writeFile(target, await toHover(hover));
        console.log(
          `  hover: ${project.imageHover} @ ${override.previewOffset}px`,
        );
      }
    }

    return {
      slug: project.slug,
      src: `/projects/${project.slug}.webp`,
      blurDataURL,
    };
  } finally {
    await context.close();
  }
}

async function contactSheet(thumbs: Thumb[]) {
  const cell = { width: 720, height: 450 };
  const gap = 16;
  const width = thumbs.length * cell.width + (thumbs.length - 1) * gap;
  const height = cell.height * 2 + gap;

  const empty = await sharp({
    create: {
      width: cell.width,
      height: cell.height,
      channels: 3,
      background: { r: 23, g: 22, b: 20 },
    },
  })
    .png()
    .toBuffer();

  const composites = [];
  for (const [row, source] of ["thumb", "hover"].entries()) {
    for (const [index, thumb] of thumbs.entries()) {
      let input = empty;
      if (source === "thumb") {
        input = await sharp(path.join(OUT_DIR, `${thumb.slug}.webp`))
          .resize(cell.width, cell.height, { fit: "cover" })
          .toBuffer();
      } else {
        const project = projects.find((entry) => entry.slug === thumb.slug);
        const file = project ? hoverPath(project) : null;
        if (file) {
          input = await sharp(file)
            .resize(cell.width, cell.height, { fit: "cover" })
            .toBuffer()
            .catch(() => empty);
        }
      }

      composites.push({
        input,
        left: index * (cell.width + gap),
        top: row * (cell.height + gap),
      });
    }
  }

  await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 11, g: 11, b: 10 },
    },
  })
    .composite(composites)
    .webp({ quality: 85 })
    .toFile(path.join(OUT_DIR, "contact-sheet.webp"));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  // Merge into the existing manifest: `--only` must never erase the other
  // projects' generated entries.
  const manifest: Record<string, { src: string; blurDataURL: string }> =
    JSON.parse(await fs.readFile(MANIFEST, "utf8").catch(() => "{}"));

  const browser = await chromium.launch();
  const captured: Thumb[] = [];
  try {
    for (const project of selected) {
      try {
        const thumb = await capture(browser, project);
        captured.push(thumb);
        manifest[thumb.slug] = {
          src: thumb.src,
          blurDataURL: thumb.blurDataURL,
        };
      } catch (error) {
        console.error(`✗ ${project.slug}:`, (error as Error).message);
      }
    }
  } finally {
    await browser.close();
  }

  if (captured.length === 0) {
    throw new Error("No thumbnails captured; refusing to rewrite the sheet.");
  }

  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2));

  const generated = `/*
 * Generated by scripts/capture-thumbnails.ts — do not edit by hand.
 * Each entry is a deterministic capture of the live site plus a 24×15 blur.
 */
export const projectThumbnails: Record<
  string,
  { src: string; blurDataURL: string }
> = ${JSON.stringify(manifest, null, 2)};
`;

  await fs.writeFile(GENERATED, generated);

  const all = Object.entries(manifest).map(([slug, value]) => ({
    slug,
    ...value,
  }));
  await contactSheet(all);

  console.log(`\n${captured.length} captured → public/projects/`);
  console.log(`${all.length} total thumbnails in the manifest`);
  console.log(
    "contact sheet → public/projects/contact-sheet.webp (thumbnails + hover frames)",
  );
}

await main();
