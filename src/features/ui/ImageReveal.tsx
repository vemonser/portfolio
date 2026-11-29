"use client";

import { useEffect, useRef, type ReactNode } from "react";

import gsap from "gsap";

import {
  getRevealProgress,
  REVEAL_MS,
  subscribeRevealProgress,
} from "@/features/motion/reveal-progress";

type Props = {
  children: ReactNode;
  className?: string;
  frameClassName?: string;
  /** How far the media is pushed in before it settles. */
  scaleFrom?: number;
  /** Offset inside the shared 1200ms reveal clock. */
  delay?: number;
  /** How long the cover collapse takes, in milliseconds. */
  duration?: number;
};

const REVEAL_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * A cover plate the colour of the page, over the frame. The plate collapses
 * downward (`scaleY: 1 -> 0`, origin bottom) on the shared reveal clock, so
 * the image is uncovered from the top edge down while the media settles from a
 * slight push-in. Both properties are compositor-only.
 *
 * The overlay is in the server markup and hidden by CSS unless JS is running,
 * so a no-JS visitor sees the image and a JS visitor never sees a full-size
 * frame flash before the cover is armed.
 */
export default function ImageReveal({
  children,
  className,
  frameClassName,
  scaleFrom = 1.16,
  delay = 300,
  duration = 500,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const frame = root.querySelector<HTMLElement>("[data-frame]");
    const media = root.querySelector<HTMLElement>("[data-media]");
    const overlay = root.querySelector<HTMLElement>("[data-overlay]");
    if (!frame || !media || !overlay) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const settle = () => {
      gsap.set(overlay, { scaleY: 0, transformOrigin: "bottom center" });
      gsap.set(media, { scale: 1 });
      frame.dataset.armed = "true";
      frame.dataset.revealed = "true";
    };

    if (reduced) {
      settle();
      return;
    }

    gsap.set(overlay, { scaleY: 1, transformOrigin: "bottom center" });
    gsap.set(media, { scale: scaleFrom });
    frame.dataset.armed = "true";

    let played = false;
    let inView = false;
    let localOnly = false;
    let timeline: gsap.core.Timeline | null = null;
    let observer: IntersectionObserver | null = null;
    let unsubscribe: (() => void) | null = null;

    const localProgress = (progress: number) =>
      clamp01((progress * REVEAL_MS - delay) / Math.max(1, duration));

    const reveal = () => {
      if (played) return;
      played = true;
      observer?.disconnect();
      observer = null;
      inView = true;

      overlay.style.willChange = "transform";
      media.style.willChange = "transform";

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          overlay.style.willChange = "";
          media.style.willChange = "";
          frame.dataset.revealed = "true";
        },
      });
      timeline = tl;
      tl.to(
        overlay,
        { scaleY: 0, duration: 1, ease: REVEAL_EASE },
        0,
      );
      tl.to(
        media,
        { scale: 1, duration: 1, ease: REVEAL_EASE },
        0,
      );

      const local = localProgress(getRevealProgress());
      if (local >= 1) {
        // Entered late: the shared clock has already passed; play locally.
        localOnly = true;
        tl.play();
      } else {
        tl.progress(local);
      }

      unsubscribe = subscribeRevealProgress((progress) => {
        if (!inView || !timeline || localOnly) return;
        const value = localProgress(progress);
        timeline.progress(value);
        if (value >= 1) frame.dataset.revealed = "true";
      });
    };

    if (!("IntersectionObserver" in window)) {
      reveal();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          reveal();
        },
        { threshold: 0.01 },
      );
      observer.observe(root);
    }

    return () => {
      observer?.disconnect();
      timeline?.kill();
      unsubscribe?.();
      gsap.killTweensOf([overlay, media]);
      overlay.style.willChange = "";
      media.style.willChange = "";
    };
  }, [delay, duration, scaleFrom]);

  return (
    <div
      ref={rootRef}
      className={className}
      data-reveal-delay={delay}
      data-reveal-duration={duration}
    >
      <div
        data-frame
        className={`relative overflow-hidden ${frameClassName ?? ""}`}
      >
        <div data-media className="absolute inset-0">
          {children}
        </div>
        <div
          data-overlay
          aria-hidden="true"
          className="image-reveal__overlay pointer-events-none absolute inset-0"
        />
      </div>
    </div>
  );
}