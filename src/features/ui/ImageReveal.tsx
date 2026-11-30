"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

const REVEAL_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

type Props = {
  children: ReactNode;
  className?: string;
  frameClassName?: string;
  /** How far the media is pushed in before it settles. */
  scaleFrom?: number;
  /** How long the cover collapse takes, in milliseconds. */
  duration?: number;
  /**
   * IntersectionObserver threshold: fraction of the image that must be inside
   * the viewport before the reveal starts. Default 0.01 (starts almost
   * immediately on enter). Use a higher value (e.g. 0.65) for images that are
   * partially below the fold so they only begin drawing once they are mostly
   * visible.
   */
  threshold?: number;
};

/**
 * A cover plate the colour of the page, over the frame. The plate collapses
 * downward (`scaleY: 1 -> 0`, origin bottom) once the host reaches the
 * IntersectionObserver `threshold`, uncovering the image from the top edge
 * down while the media settles from a slight push-in. Both properties are
 * compositor-only.
 *
 * The reveal plays as one fresh animation the moment the image enters the
 * viewport — it is not scrubbed against the shared page-reveal clock, so a
 * below-fold image starts from the beginning when the reader scrolls to it,
 * instead of jumping in halfway through (or already finished).
 *
 * The overlay is in the server markup and hidden by CSS unless JS is running,
 * so a no-JS visitor sees the image and a JS visitor never sees a full-size
 * frame flash before the cover is armed. The overlay covers the frame's
 * border-box (including any hairline border) so nothing peeks out around the
 * edges while the cover is down.
 */
export default function ImageReveal({
  children,
  className,
  frameClassName,
  scaleFrom = 1.16,
  duration = 500,
  threshold = 0.01,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const frame = root.querySelector<HTMLElement>("[data-frame]");
    const mediaClip = root.querySelector<HTMLElement>("[data-media-clip]");
    const media = root.querySelector<HTMLElement>("[data-media]");
    const overlay = root.querySelector<HTMLElement>("[data-overlay]");
    if (!frame || !mediaClip || !media || !overlay) return;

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

    let started = false;

    const reveal = () => {
      if (started) return;
      started = true;

      overlay.style.willChange = "transform";
      media.style.willChange = "transform";

      // GSAP duration is in seconds; convert ms -> s.
      const dur = duration / 1000;

      gsap.to(overlay, {
        scaleY: 0,
        duration: dur,
        ease: REVEAL_EASE,
        transformOrigin: "bottom center",
        onComplete: () => {
          overlay.style.willChange = "";
          media.style.willChange = "";
          frame.dataset.revealed = "true";
        },
      });
      gsap.to(media, {
        scale: 1,
        duration: dur,
        ease: REVEAL_EASE,
        onComplete: () => {
          media.style.willChange = "";
        },
      });
    };

    if (!("IntersectionObserver" in window)) {
      reveal();
    } else {
      let observer: IntersectionObserver | null = null;
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer?.disconnect();
          observer = null;
          reveal();
        },
        { threshold },
      );
      observer.observe(root);

      return () => {
        observer?.disconnect();
      };
    }
  }, [duration, scaleFrom, threshold]);

  return (
    <div
      ref={rootRef}
      className={className}
      data-reveal-duration={duration}
    >
      {/* `relative` only — overflow lives on [data-media-clip] so the overlay
          can reach the border-box and cover any hairline border. */}
      <div
        data-frame
        className={`relative ${frameClassName ?? ""}`}
      >
        {/* Clips the scaled-up media to the frame's padding-box without
              clipping the overlay, which must cover the border-box. */}
        <div
          data-media-clip
          className="absolute inset-0 overflow-hidden"
        >
          <div data-media className="absolute inset-0">
            {children}
          </div>
        </div>
        {/* Covers the border-box (padding-box + border-width) so any hairline
            border is hidden while the cover is down. Extending beyond the
            padding-box is safe because [data-frame] no longer clips
            descendants. */}
        <div
          data-overlay
          aria-hidden="true"
          className="image-reveal__overlay pointer-events-none absolute inset-0"
          style={{ inset: `calc(var(--line-w, 1px) * -1)` }}
        />
      </div>
    </div>
  );
}
