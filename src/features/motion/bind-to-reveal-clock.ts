"use client";

import gsap from "gsap";

import {
  getRevealProgress,
  REVEAL_MS,
  subscribeRevealProgress,
} from "./reveal-progress";

/**
 * Positions an animation on the shared reveal clock.
 *
 * The clock is LINEAR and in real time (`progress * REVEAL_MS` milliseconds).
 * Three situations, one rule:
 *
 *  1. The clock has not finished (a direct load under the loader, or a route
 *     transition): the element FOLLOWS it. `apply` is called with the clock's
 *     progress and the equivalent seconds, so the caller scrubs its own
 *     timeline once and applies its own ease once. When the clock reaches 1
 *     a timeline continues in real time, so a long delay or stagger never
 *     freezes half way.
 *  2. The element engages after the clock has already finished (it scrolled
 *     into view later): it runs a PRIVATE copy of the same clock, 0 -> 1 over
 *     REVEAL_MS in real time, through the exact same code path as (1). It
 *     never jumps to the end.
 *  3. Reduced motion: final state immediately.
 *
 * `tlOrApply` is a paused GSAP timeline (scrubbed with `tl.time(seconds)`) or
 * a custom `apply(progress, seconds)` function.
 *
 * Returns a cleanup function (disconnects, unsubscribes, kills the timeline).
 */
export type RevealApply = (progress: number, seconds: number) => void;

type BindOptions = {
  /** Milliseconds to wait after the clock starts before this element animates. */
  delay?: number;
  /** Element to observe for entering the viewport. */
  element: HTMLElement;
  /**
   * The caller already knows the element is in view (or has its own
   * observer): engage immediately, do not wait for an IntersectionObserver.
   */
  isInView?: boolean;
  /** Fired once, when the element starts engaging with the clock. */
  onStart?: () => void;
  /** Fired once, when the animation reaches its end. */
  onComplete?: () => void;
  /**
   * Timeline elements that engage in the same burst (the first viewport, or
   * several blocks entering together) are offset one after another instead of
   * starting as one. Default true. It never applies to custom `apply`
   * consumers or to `isInView` hosts (Line / Field), which own their own
   * stagger; pass false to opt a timeline out as well.
   */
  cascade?: boolean;
};

/*
 * Cascade. Two cases, neither depends on how the browser happens to space the
 * engage() calls in time (that was measured: they are NOT close together).
 *
 * 1. The clock is still parked at 0 (under the loader or the route curtain):
 *    every element of the first viewport is waiting for the same moment, so
 *    each one is offset by its vertical position. Top of the viewport starts
 *    first, the bottom CASCADE_SPAN_MS later. Order-independent and stable.
 * 2. The clock is already running or finished (blocks scrolled into view): an
 *    element that engages alone starts at once; several that engage in the same
 *    burst (less than BATCH_WINDOW_MS apart) wait BATCH_STEP_MS longer each,
 *    up to BATCH_MAX steps.
 */
const CASCADE_SPAN_MS = 420;
const BATCH_WINDOW_MS = 100;
const BATCH_STEP_MS = 70;
const BATCH_MAX = 6;
let lastEngageAt = -Infinity;
let batchIndex = 0;

function nextBatchOffsetMs(): number {
  const now = performance.now();
  batchIndex = now - lastEngageAt <= BATCH_WINDOW_MS ? batchIndex + 1 : 0;
  lastEngageAt = now;
  return Math.min(batchIndex, BATCH_MAX) * BATCH_STEP_MS;
}

function cascadeOffsetMs(element: HTMLElement): number {
  if (getRevealProgress() === 0) {
    const top = element.getBoundingClientRect().top;
    const t = Math.min(1, Math.max(0, top / window.innerHeight));
    return Math.round(t * CASCADE_SPAN_MS);
  }
  return nextBatchOffsetMs();
}

export function bindToRevealClock(
  tlOrApply: gsap.core.Timeline | RevealApply,
  options: BindOptions,
): () => void {
  const {
    delay = 0,
    element,
    isInView = false,
    onStart,
    onComplete,
    cascade = true,
  } = options;
  let delayMs = delay;

  let timeline: gsap.core.Timeline | null =
    typeof (tlOrApply as gsap.core.Timeline).time === "function"
      ? (tlOrApply as gsap.core.Timeline)
      : null;

  const apply: RevealApply = timeline
    ? (_progress, seconds) => {
        timeline?.time(seconds); // events suppressed: we detect the end below
      }
    : (tlOrApply as RevealApply);

  const toSeconds = (progress: number) =>
    Math.max(0, (progress * REVEAL_MS - delayMs) / 1000);

  let revealed = false;
  let engaged = false;
  let following = false;
  let observer: IntersectionObserver | null = null;
  let unsubscribe: (() => void) | null = null;
  let localClock: gsap.core.Tween | null = null;

  const stopFollowing = () => {
    following = false;
    unsubscribe?.();
    unsubscribe = null;
    localClock?.kill();
    localClock = null;
  };

  const complete = () => {
    if (revealed) return;
    revealed = true;
    stopFollowing();
    onComplete?.();
  };

  // After the hand-off the timeline plays by itself; this fires when it ends.
  // Zero length at the very end, so it does not change the duration.
  if (timeline) timeline.call(complete, [], timeline.duration());

  /** One step of the clock (shared or private). */
  const follow = (progress: number) => {
    if (!following || revealed) return;
    apply(progress, toSeconds(progress));

    if (timeline) {
      if (timeline.time() >= timeline.duration()) {
        complete();
        return;
      }
      if (progress >= 1) {
        // Clock over, timeline not: carry on from the same spot.
        stopFollowing();
        timeline.play();
      }
    } else if (progress >= 1) {
      complete();
    }
  };

  const engage = () => {
    if (engaged || revealed) return;
    engaged = true;
    if (cascade && timeline && !isInView) {
      delayMs = delay + cascadeOffsetMs(element);
    }
    onStart?.();
    observer?.disconnect();
    observer = null;
    following = true;

    if (getRevealProgress() >= 1) {
      // The clock already finished: run our own copy of it in real time.
      const state = { p: 0 };
      localClock = gsap.to(state, {
        p: 1,
        duration: REVEAL_MS / 1000,
        ease: "none",
        onUpdate: () => follow(state.p),
      });
      return;
    }

    // Calls `follow` once immediately with the current value.
    const off = subscribeRevealProgress(follow);
    if (following && !revealed) unsubscribe = off;
    else off();
  };

  const cleanup = () => {
    observer?.disconnect();
    observer = null;
    stopFollowing();
    timeline?.kill();
    timeline = null;
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (timeline) timeline.progress(1);
    else apply(1, toSeconds(1));
    complete();
    return cleanup;
  }

  // Parked state, before the element engages with the clock.
  apply(0, toSeconds(0));

  if (isInView || !("IntersectionObserver" in window)) {
    engage();
  } else {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) engage();
      },
      { threshold: 0.01 },
    );
    observer.observe(element);
  }

  return cleanup;
}