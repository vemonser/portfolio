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
 * While the clock runs, `apply` is called with `progress` (0..1) and the
 * equivalent seconds, so the caller scrubs its own timeline exactly once and
 * applies its own ease exactly once. When the clock reaches 1 the animation
 * continues in real time, so a long delay or a long stagger never freezes
 * halfway. Elements below the fold are observed and play in real time when
 * they enter the viewport.
 *
 * `tlOrApply` is either a paused GSAP timeline (scrubbed with
 * `tl.time(seconds)`) or a custom `apply(progress, seconds)` function.
 *
 * Returns a cleanup function (disconnects the observer, unsubscribes, kills
 * the timeline).
 */
export type RevealApply = (progress: number, seconds: number) => void;

type BindOptions = {
  /** Milliseconds to wait after the clock starts before this element animates. */
  delay?: number;
  /** Element to observe for entering the viewport. */
  element: HTMLElement;
  /** Start already in view (no IntersectionObserver support, or pre-observed). */
  isInView?: boolean;
  /** Fired once the element starts engaging with the clock (enters the viewport
      or is already in view). Used to mark the element as "prepared". */
  onStart?: () => void;
  /** Fired once the animation reaches its end. */
  onComplete?: () => void;
};

export function bindToRevealClock(
  tlOrApply: gsap.core.Timeline | RevealApply,
  options: BindOptions,
): () => void {
  const { delay = 0, element, isInView = false, onStart, onComplete } = options;

  let timeline: gsap.core.Timeline | null = null;
  let apply: RevealApply;
  if (
    tlOrApply &&
    typeof (tlOrApply as gsap.core.Timeline).time === "function"
  ) {
    timeline = tlOrApply as gsap.core.Timeline;
    apply = (progress, seconds) => {
      timeline!.time(seconds);
      if (timeline!.time() >= timeline!.duration()) {
        complete();
      }
    };
  } else {
    apply = tlOrApply as RevealApply;
  }

  const seconds = (progress: number) =>
    Math.max(0, (progress * REVEAL_MS - delay) / 1000);

  let revealed = false;
  let inView = isInView;
  let localOnly = false;
  let observer: IntersectionObserver | null = null;
  let unsubscribe: (() => void) | null = null;

  const complete = () => {
    revealed = true;
    onComplete?.();
  };

  /** Put the playhead where the clock says. Events are suppressed by time(). */
  const scrub = (progress: number) => {
    if (revealed || localOnly) return;
    apply(progress, seconds(progress));
    if (progress >= 1) {
      // The clock is over. Carry on from the same spot in real time instead
      // of freezing wherever the clock happened to stop.
      localOnly = true;
      apply(1, seconds(1));
      if (timeline) {
        if (timeline.time() >= timeline.duration()) complete();
        else timeline.play();
      } else {
        complete();
      }
    }
  };

  const start = () => {
    if (revealed || inView) return;
    inView = true;
    onStart?.();
    observer?.disconnect();
    observer = null;
    scrub(getRevealProgress());
    if (getRevealProgress() >= 1) {
      localOnly = true;
      if (timeline) timeline.play();
      else complete();
      return;
    }
    unsubscribe = subscribeRevealProgress((progress) => {
      if (!inView || revealed || localOnly) return;
      scrub(progress);
    });
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply(1, seconds(1));
    complete();
    return () => {
      unsubscribe?.();
      observer?.disconnect();
      timeline?.kill();
    };
  }

  // Start state: progress 0, before entering the viewport / before the clock.
  apply(0, seconds(0));

  if (isInView) {
    start();
  } else if (!("IntersectionObserver" in window)) {
    start();
  } else {
    observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        start();
      },
      { threshold: 0.01 },
    );
    observer.observe(element);
  }

  return () => {
    observer?.disconnect();
    observer = null;
    unsubscribe?.();
    unsubscribe = null;
    timeline?.kill();
    timeline = null;
  };
}
