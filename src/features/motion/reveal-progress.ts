"use client";

import gsap from "gsap";

/**
 * One clock for every entrance on the site.
 *
 * The route curtain owns the clock during a navigation: it calls
 * `setRevealProgress` on every frame of its reveal. On a direct page load the
 * reveal gate calls `animateRevealToEnd` once the loader is gone. Components
 * subscribe and map the 0..1 progress to their own local window, so the content
 * rises with the curtain edge instead of waiting under it.
 */
export const REVEAL_MS = 1200;

let progress = 0;
let driven = false;
let tween: gsap.core.Tween | null = null;
const listeners = new Set<(progress: number) => void>();

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

if (typeof document !== "undefined") {
  document.documentElement.dataset.revealProgress = "0";
}

export function getRevealProgress(): number {
  return progress;
}

/** True once the curtain (or the initial loader) has taken the clock. */
export function isRevealDriven(): boolean {
  return driven;
}

export function setRevealProgress(value: number) {
  driven = true;
  const next = clamp01(value);
  if (next === progress) return;
  progress = next;
  if (typeof document !== "undefined") {
    document.documentElement.dataset.revealProgress = progress.toFixed(3);
  }
  for (const listener of listeners) listener(progress);
}

/** Direct load: the loader opens the gate, then the content gets one clock. */
export function animateRevealToEnd() {
  if (driven || progress >= 1) return;
  driven = true;
  tween?.kill();
  const state = { p: progress };
  tween = gsap.to(state, {
    p: 1,
    duration: Math.max(0.001, (REVEAL_MS / 1000) * (1 - progress)),
    ease: "expo.out",
    onUpdate: () => setRevealProgress(state.p),
  });
}

export function subscribeRevealProgress(
  listener: (progress: number) => void,
): () => void {
  listeners.add(listener);
  listener(progress);
  return () => {
    listeners.delete(listener);
  };
}