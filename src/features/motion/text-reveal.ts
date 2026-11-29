"use client";

import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

import { bindToRevealClock } from "./bind-to-reveal-clock";

gsap.registerPlugin(SplitText);

export type TextSplit = "lines" | "words";

// The same curve as the loading screen's letter entrance and the route
// curtain's label, so every masked arrival reads as the same gesture.
const EASE = "expo.out";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Splits one element into masked lines or words and reveals them from below
 * once it reaches the viewport.
 *
 * The shared reveal clock is linear and in real time (`progress * REVEAL_MS`
 * milliseconds). While the clock runs, the element's timeline is positioned on
 * it with `time()`, so the rise moves with the retracting curtain edge. The
 * element's own ease is applied once, by its tween. When the clock finishes
 * before the timeline does, the timeline simply continues in real time, so a
 * long delay or a long stagger never freezes half way.
 *
 * Elements below the fold keep the IntersectionObserver and play in real time
 * when they arrive.
 */
export function setupTextReveal(
  element: HTMLElement,
  { split = "lines", stagger, delay = 140, duration = 1200 }: Options = {},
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

  // Each unit's own rise, and the gap between units, in seconds.
  const perUnit = duration / 1000;
  const step = (stagger ?? (split === "words" ? 30 : 90)) / 1000;
  const unitDisplay = split === "words" ? "inline-block" : "block";
  const applyDisplay = (nodes: ArrayLike<HTMLElement>) => {
    for (const node of Array.from(nodes)) node.style.display = unitDisplay;
  };

  let splitter: SplitText | null = null;
  let cleanup: (() => void) | null = null;

  const start = (targets: HTMLElement[]) => {
    applyDisplay(targets);

    if (targets.length === 0) {
      element.dataset.prepared = "true";
      element.dataset.revealed = "true";
      return;
    }

    // Start state: every unit one line below the mask.
    gsap.set(targets, { yPercent: 110 });

    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        element.dataset.revealed = "true";
      },
    });
    tl.to(targets, {
      yPercent: 0,
      duration: perUnit,
      ease: EASE,
      stagger: step,
      overwrite: "auto",
    });

    cleanup = bindToRevealClock(tl, {
      element,
      delay,
      onStart: () => {
        element.dataset.prepared = "true";
      },
      onComplete: () => {
        element.dataset.revealed = "true";
      },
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
        start((split === "words" ? self.words : self.lines) as HTMLElement[]);
      },
    });
  } catch {
    element.dataset.prepared = "true";
    element.dataset.revealed = "true";
  }

  return () => {
    cleanup?.();
    splitter?.revert();
    splitter = null;
    delete element.dataset.textReveal;
    delete element.dataset.prepared;
    delete element.dataset.revealed;
    delete element.dataset.revealDelay;
    delete element.dataset.revealDuration;
  };
}

type Options = {
  /** Lines suit prose; words suit display type. */
  split?: TextSplit;
  /** Stagger between units, in milliseconds. */
  stagger?: number;
  /** Wait after the reveal clock starts, in milliseconds. */
  delay?: number;
  /** How long EACH line/word takes to rise, in milliseconds. */
  duration?: number;
};
