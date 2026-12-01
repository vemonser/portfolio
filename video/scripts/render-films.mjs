#!/usr/bin/env node
/**
 * Render one project's motion film into video/out/<slug>/.
 *
 *   node video/scripts/render-films.mjs advrt
 *   node video/scripts/render-films.mjs all
 *
 * The film is the `ProjectFilm<Slug>` composition: a 444-frame camera move
 * through the project's own captures. Delivered as H.264 (CRF ladder to fit
 * the budget) plus a VP9 webm and a poster frame.
 */
import { execFileSync } from "node:child_process";
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VIDEO_ROOT = path.resolve(HERE, "..");
const REMOTION = path.join(VIDEO_ROOT, "node_modules", ".bin", "remotion");
const ENTRY = "src/index.ts";
const OUT_ROOT = path.join(VIDEO_ROOT, "out");
const TMP_ROOT = path.join(VIDEO_ROOT, ".tmp", "films");

const SLUGS = ["anom-creative", "advrt", "al-ghaith", "fambam"];
const BUDGET = 3 * 1024 * 1024;
const CRF_LADDER = [23, 26, 29, 32, 35];

const arg = process.argv[2];
if (!arg) {
  console.error("Usage: node video/scripts/render-films.mjs <slug|all>");
  console.error(`Valid: ${SLUGS.join(", ")}, all`);
  process.exit(1);
}
const selected = arg === "all" ? SLUGS : SLUGS.filter((s) => s === arg);
if (selected.length === 0) {
  console.error(`Unknown project "${arg}".`);
  process.exit(1);
}

const compositionId = (slug) =>
  `ProjectFilm${slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}`;

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

function run(command, args) {
  try {
    return execFileSync(command, args, {
      cwd: VIDEO_ROOT,
      encoding: "utf8",
      timeout: 30 * 60 * 1000,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (error.stdout) console.error(String(error.stdout).slice(-4000));
    if (error.stderr) console.error(String(error.stderr).slice(-8000));
    throw error;
  }
}

await mkdir(TMP_ROOT, { recursive: true });

for (const slug of selected) {
  const id = compositionId(slug);
  const outDir = path.join(OUT_ROOT, slug);
  await mkdir(outDir, { recursive: true });

  const intermediate = path.join(TMP_ROOT, `${slug}.mp4`);
  console.log(`\n━━ ${slug} · ${id} ━━`);
  run(REMOTION, [
    "render", ENTRY, id, intermediate,
    "--codec=h264", "--crf=12", "--x264-preset=veryfast",
    "--pixel-format=yuv420p", "--muted", "--concurrency=2",
    "--overwrite", "--log=error",
  ]);

  const mp4 = path.join(outDir, `${slug}-motion.mp4`);
  let chosen = null;
  for (const crf of CRF_LADDER) {
    run("ffmpeg", [
      "-y", "-i", intermediate, "-c:v", "libx264", "-crf", String(crf),
      "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
      "-an", mp4,
    ]);
    const { size } = await stat(mp4);
    chosen = { crf, size };
    console.log(`    CRF ${crf}: ${mb(size)}`);
    if (size <= BUDGET) break;
  }

  const webm = path.join(outDir, `${slug}-motion.webm`);
  run("ffmpeg", [
    "-y", "-i", intermediate, "-c:v", "libvpx-vp9", "-crf", "34",
    "-b:v", "0", "-row-mt", "1", "-an", webm,
  ]);

  const poster = path.join(outDir, `${slug}-motion.poster.jpg`);
  run("ffmpeg", ["-y", "-i", intermediate, "-frames:v", "1", "-q:v", "2", poster]);

  console.log(`    → ${path.relative(VIDEO_ROOT, mp4)} (${mb(chosen.size)}, CRF ${chosen.crf})`);
  console.log(`    → ${path.relative(VIDEO_ROOT, webm)}`);
  console.log(`    → ${path.relative(VIDEO_ROOT, poster)}`);
}