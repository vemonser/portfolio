"use client";

import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

import {
  getRevealProgress,
  REVEAL_MS,
  subscribeRevealProgress,
} from "./reveal-progress";

gsap.registerPlugin(SplitText);

export type TextSplit = "lines" | "words";

type Options = {
  /** Lines suit prose; words suit display type. */
  split?: TextSplit;
  /** Stagger between units, in milliseconds. */
  stagger?: number;
  /** Offset inside the shared 1200ms reveal clock. */
  delay?: number;
  /** How long this element's own rise takes, in milliseconds. */
  duration?: number;
};

// The same rise as the loading screen's letter entrance and the route
// curtain's label: one duration, one curve, so every masked arrival reads as
// the same gesture.
const DURATION = 1;
const EASE = "expo.out";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Splits one element into masked lines or words and reveals them from below
 * once it reaches the viewport.
 *
 * The rise is not a timer: it is a function of the shared reveal clock. During
 * a route transition the curtain sets that clock on every frame, so the text
 * moves with the retracting edge. On a direct load the reveal gate starts the
 * same clock once the loader is gone. Elements below the fold keep the
 * IntersectionObserver and play locally when they arrive.
 */
export function setupTextReveal(
  element: HTMLElement,
  { split = "lines", stagger, delay = 140, duration = 900 }: Options = {},
): () => void {
  element.dataset.revealDelay = String(delay);
  element.dataset.revealDuration = String(duration);

  if (!element.textContent?.trim()) {
    element.dataset.textReveal = "";
    element.dataset.prepared = "true";
    element.dataset.revealed = "true";
    return () => {
      delete element.dataset.textReveal;
      delete element.dataset.prepared;
      delete element.dataset.revealed;
    };
  }

  if (prefersReducedMotion()) {
    element.dataset.textReveal = "";
    element.dataset.prepared = "true";
    element.dataset.revealed = "true";
    return () => {
      delete element.dataset.textReveal;
      delete element.dataset.prepared;
      delete element.dataset.revealed;
    };
  }

  element.dataset.textReveal = "";

  const step = (stagger ?? (split === "words" ? 30 : 70)) / 1000;
  const unitDisplay = split === "words" ? "inline-block" : "block";
  const applyDisplay = (nodes: ArrayLike<HTMLElement>) => {
    for (const node of Array.from(nodes)) node.style.display = unitDisplay;
  };

  const localProgress = (progress: number) =>
    clamp01((progress * REVEAL_MS - delay) / Math.max(1, duration));

  let revealed = false;
  let inView = false;
  let localOnly = false;
  let observer: IntersectionObserver | null = null;
  let timeline: gsap.core.Timeline | null = null;
  let unsubscribe: (() => void) | null = null;
  let splitter: SplitText | null = null;

  const complete = () => {
    revealed = true;
    element.dataset.revealed = "true";
  };

  const playLocal = (targets: HTMLElement[], late: boolean) => {
    if (revealed || targets.length === 0) return;
    element.dataset.prepared = "true";
    const tl = gsap.timeline({ paused: true, onComplete: complete });
    tl.to(targets, {
      yPercent: 0,
      duration: DURATION,
      ease: EASE,
      stagger: step,
      overwrite: "auto",
    });
    timeline = tl;

    if (late) {
      // The clock already passed this element (it entered the viewport late).
      localOnly = true;
      tl.play();
      return;
    }
    tl.progress(localProgress(getRevealProgress()));
  };

  const prepare = (targets: HTMLElement[]) => {
    applyDisplay(targets);
    observer?.disconnect();
    observer = null;
    timeline?.kill();
    timeline = null;
    unsubscribe?.();
    unsubscribe = null;

    if (targets.length === 0) {
      element.dataset.prepared = "true";
      element.dataset.revealed = "true";
      return;
    }

    if (revealed) {
      gsap.set(targets, { yPercent: 0 });
      return;
    }

    localOnly = false;
    gsap.set(targets, { yPercent: 110 });

    if (!("IntersectionObserver" in window)) {
      inView = true;
      playLocal(targets, localProgress(getRevealProgress()) >= 1);
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          inView = true;
          observer?.disconnect();
          observer = null;
          playLocal(targets, localProgress(getRevealProgress()) >= 1);
        },
        { threshold: 0.01 },
      );
      observer.observe(element);
    }

    // The shared clock drives the timeline while the element is in view.
    unsubscribe = subscribeRevealProgress((progress) => {
      if (!inView || !timeline || revealed || localOnly) return;
      const local = localProgress(progress);
      timeline.progress(local);
      if (local >= 1) complete();
    });
  };

  try {
    splitter = new SplitText(element, {
      type: split,
      mask: split,
      tag: "span",
      aria: "none",
      linesClass: "tr-line",
      wordsClass: "tr-word",
      autoSplit: true,
      onSplit(self) {
        applyDisplay(self.masks as unknown as HTMLElement[]);
        prepare((split === "words" ? self.words : self.lines) as HTMLElement[]);
      },
    });
  } catch {
    element.dataset.prepared = "true";
    element.dataset.revealed = "true";
  }

  return () => {
    observer?.disconnect();
    observer = null;
    timeline?.kill();
    timeline = null;
    unsubscribe?.();
    unsubscribe = null;
    splitter?.revert();
    splitter = null;
    delete element.dataset.textReveal;
    delete element.dataset.prepared;
    delete element.dataset.revealed;
    delete element.dataset.revealDelay;
    delete element.dataset.revealDuration;
  };
}