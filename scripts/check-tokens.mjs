#!/usr/bin/env node
/**
 * Fails the build when a component reaches for a raw length instead of a token.
 *
 * The design system is only real if something enforces it. `editorial.ts` says
 * a spacing value outside the scale does not belong in the build; this is the
 * check that makes that sentence true.
 *
 * Rule: in `src` and its `.tsx` files, an arbitrary value (`[...]`) may not contain a raw
 * `px`/`rem` literal. `var(--token)`, `%`, unitless numbers and `calc()` are
 * fine — they resolve through the system rather than around it.
 *
 * Exceptions live in `token-allowlist.mjs`, each with a reason. Adding one is a
 * reviewable decision, not a silent escape hatch.
 *
 * Run: `pnpm check:tokens`
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { ALLOWLIST } from "./token-allowlist.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const SRC = join(ROOT, "src");

/** `[...]` with a raw px/rem literal inside, e.g. `h-[11px]`, `top-[1.95rem]`. */
const RAW_LENGTH = /\[[^\]]*\b\d+(?:\.\d+)?(?:px|rem)\b[^\]]*\]/g;

/**
 * `[var(--space-*)]` — the spacing scale written as an arbitrary value instead
 * of a Tailwind step. `--space-4` is `12`, `--space-5` is `24`, and so on.
 */
const SPACE_VAR = /\[var\(--space-[0-8]\)\]/g;

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith(".tsx")) out.push(full);
  }
  return out;
}

const allowed = new Set(
  ALLOWLIST.map(({ file, value }) => `${file}::${value}`),
);

const violations = [];

for (const file of walk(SRC)) {
  const rel = relative(ROOT, file);
  const lines = readFileSync(file, "utf8").split("\n");

  lines.forEach((line, index) => {
    for (const match of line.matchAll(RAW_LENGTH)) {
      const value = match[0];
      if (allowed.has(`${rel}::${value}`)) continue;
      violations.push({ file: rel, line: index + 1, value });
    }
    for (const match of line.matchAll(SPACE_VAR)) {
      violations.push({ file: rel, line: index + 1, value: match[0] });
    }
  });
}

if (violations.length === 0) {
  console.log("check:tokens — clean (no raw px/rem arbitrary values)");
  process.exit(0);
}

console.error(
  `check:tokens — ${violations.length} raw length value(s) outside the token system\n`,
);

for (const { file, line, value } of violations) {
  console.error(`  ${file}:${line}  ${value}`);
}

console.error(
  "\nUse a token (var(--text-*), var(--size-*)), a Tailwind step (mt-12," +
    " gap-4, px-6), a percentage, or add an entry with a reason to" +
    "\nscripts/token-allowlist.mjs.",
);
console.error("See docs/styling.md for the contract.");

process.exit(1);