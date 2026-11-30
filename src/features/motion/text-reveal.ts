"use client";

import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

import { bindToRevealClock } from "./bind-to-reveal-clock";

gsap.registerPlugin(SplitText);

export type TextSplit = "lines" | "words";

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

// The same curve as the loading screen's letter entrance and the route
// curtain's label, so every masked arrival reads as the same gesture.
// expo.out is very front-loaded (about 90% of the rise happens in the first
// third of `duration`), so the stagger has to be generous to stay visible.
const EASE = "expo.out";

const DEFAULT_STAGGER_WORDS_MS = 55;
const DEFAULT_STAGGER_LINES_MS = 110;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Splits one element into masked lines or words and reveals them from below
 * once it reaches the viewport.
 *
 * Timing lives in bindToRevealClock: the element follows the shared linear
 * reveal clock while it runs (so the rise moves with the retracting curtain
 * edge), and an element that arrives after the clock has finished runs its own
 * copy of it in real time. The element's own ease is applied once, by its
 * tween.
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
  const step =
    (stagger ??
      (split === "words"
        ? DEFAULT_STAGGER_WORDS_MS
        : DEFAULT_STAGGER_LINES_MS)) / 1000;
  const unitDisplay = split === "words" ? "inline-block" : "block";
  const applyDisplay = (nodes: ArrayLike<HTMLElement>) => {
    for (const node of Array.from(nodes)) node.style.display = unitDisplay;
  };

  let splitter: SplitText | null = null;
  let cleanup: (() => void) | null = null;
  // Survives re-splits: once the text has arrived it must never be hidden and
  // played again because the window was resized or a font finished loading.
  let done = false;

  const start = (targets: HTMLElement[]) => {
    // autoSplit calls this again on every re-split. Drop the previous binding
    // (subscription, observer, timeline) before making a new one.
    cleanup?.();
    cleanup = null;

    applyDisplay(targets);

    if (targets.length === 0) {
      done = true;
      element.dataset.prepared = "true";
      element.dataset.revealed = "true";
      return;
    }

    if (done) {
      gsap.set(targets, { yPercent: 0 });
      element.dataset.prepared = "true";
      element.dataset.revealed = "true";
      return;
    }

    // Start state: every unit one line below the mask.
    gsap.set(targets, { yPercent: 110 });

    const tl = gsap.timeline({ paused: true });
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
        done = true;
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
    cleanup = null;
    splitter?.revert();
    splitter = null;
    delete element.dataset.textReveal;
    delete element.dataset.prepared;
    delete element.dataset.revealed;
    delete element.dataset.revealDelay;
    delete element.dataset.revealDuration;
  };
}
