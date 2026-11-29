"use client";

import gsap from "gsap";

/**
 * One clock for every entrance on the site.
 *
 * The clock is LINEAR and measured in real time: `progress * REVEAL_MS` is the
 * number of milliseconds since the reveal started. It carries no easing on
 * purpose. Each element applies its own ease exactly once, so a 1s expo.out
 * rise is really a 1s expo.out rise and the stagger stays visible.
 *
 * The route curtain owns the clock during a navigation: it calls
 * `setRevealProgress` on every frame of its reveal. On a direct page load the
 * reveal gate calls `animateRevealToEnd` once the loader is gone. Components
 * subscribe and use the value to scrub their own timelines; when the clock
 * reaches 1 they continue in real time.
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

/**
 * Park the clock at 0 for the next page, WITHOUT notifying listeners.
 *
 * Called by the route curtain right before it pushes the new route. Without
 * it the clock is still at 1 from the previous transition, so the new page's
 * elements mount believing the reveal is over and play in real time underneath
 * the curtain, before anyone can see them. Silent on purpose: the old page is
 * still on screen at this moment and must not scrub backwards.
 */
export function resetRevealProgress() {
  tween?.kill();
  tween = null;
  progress = 0;
  // Stay "driven": the direct-load gate must never start a second clock.
  driven = true;
  if (typeof document !== "undefined") {
    document.documentElement.dataset.revealProgress = "0";
  }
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
    // Linear: the clock is time. Easing belongs to the elements, not to it.
    ease: "none",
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
