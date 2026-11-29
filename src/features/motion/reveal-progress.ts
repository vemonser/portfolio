"use client";

import gsap from "gsap";

/**
 * One clock for the page content's entrance.
 *
 * It starts only after the thing that was covering the page is gone: the
 * page loader on a direct load, or the route curtain after its reveal. During
 * a route transition the incoming page mounts parked at 0 and stays parked
 * while the curtain is still painted; the gate starts this clock when the
 * curtain detaches. The content never animates underneath the transition.
 */
export const REVEAL_MS = 1200;

let progress = 0;
let tween: gsap.core.Tween | null = null;
const listeners = new Set<(progress: number) => void>();

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

if (typeof document !== "undefined") {
  document.documentElement.dataset.revealProgress = "0";
}

export function getRevealProgress(): number {
  return progress;
}

export function setRevealProgress(value: number) {
  const next = clamp01(value);
  if (next === progress) return;
  progress = next;
  if (typeof document !== "undefined") {
    document.documentElement.dataset.revealProgress = progress.toFixed(3);
  }
  for (const listener of listeners) listener(progress);
}

/**
 * Reset to 0 and run 0..1 once. Called by the gate exactly when the loader or
 * the route curtain is gone. Any previous pass is killed first so a fast
 * navigation cannot leave a half-finished clock behind.
 */
export function startRevealClock() {
  tween?.kill();
  progress = 0;
  if (typeof document !== "undefined") {
    document.documentElement.dataset.revealProgress = "0";
  }
  for (const listener of listeners) listener(0);

  const state = { p: 0 };
  tween = gsap.to(state, {
    p: 1,
    duration: REVEAL_MS / 1000,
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