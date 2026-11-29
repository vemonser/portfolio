"use client";

import { useEffect, useRef, type RefObject } from "react";

import gsap from "gsap";

import { bindToRevealClock } from "./bind-to-reveal-clock";

/**
 * One IntersectionObserver shared by every line host, so dozens of dividers
 * don't each create their own observer. A host registers with onEnter; the
 * observer fires it once when the host enters the viewport (threshold 0.01).
 */
const entries = new Map<HTMLElement, () => void>();
let sharedObserver: IntersectionObserver | null = null;

function startObserver(): void {
  if (sharedObserver || typeof window === "undefined") return;
  sharedObserver = new IntersectionObserver(
    (received) => {
      for (const entry of received) {
        if (!entry.isIntersecting) continue;
        const target = entry.target as HTMLElement;
        const onEnter = entries.get(target);
        if (!onEnter) continue;
        entries.delete(target);
        sharedObserver?.unobserve(target);
        onEnter();
      }
    },
    { threshold: 0.01 },
  );
}

function observeLine(element: HTMLElement, onEnter: () => void): () => void {
  startObserver();
  sharedObserver!.observe(element);
  entries.set(element, onEnter);
  return () => {
    entries.delete(element);
    sharedObserver?.unobserve(element);
  };
}

export type LineRevealOptions = {
  /** Wait after the reveal clock starts, in milliseconds. */
  delay?: number;
  /** How long the line takes to draw, in milliseconds (default ~1100). */
  duration?: number;
};

/**
 * Binds a host's `--line-p` tween to the shared reveal clock.
 *
 * The caller (Line) must already have set `--line-p: 0` inline (layout
 * effect) and ensured the host is positioned (position: relative when static).
 * The host element stays at exactly the same size; only the pseudo paints.
 *
 * Returns a cleanup function.
 */
export function useLineReveal(
  ref: RefObject<HTMLElement | null>,
  { delay = 0, duration = 1100 }: LineRevealOptions = {},
): () => void {
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return undefined;

    let bound: (() => void) | null = null;

    const start = (): void => {
      const tl = gsap.timeline({ paused: true });
      tl.to(host, {
        "--line-p": 1,
        duration: duration / 1000,
        ease: "expo.out",
        overwrite: "auto",
      });
      bound = bindToRevealClock(tl, { element: host, delay, isInView: true });
    };

    const stopObserving = observeLine(host, start);

    cleanupRef.current = (): void => {
      stopObserving();
      bound?.();
      bound = null;
    };
    return (): void => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [ref, delay, duration]);

  return (): void => {
    cleanupRef.current?.();
    cleanupRef.current = null;
  };
}
