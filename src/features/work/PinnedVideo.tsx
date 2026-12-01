"use client";

import { useEffect, useRef } from "react";

import ProjectVideo from "./ProjectVideo";

type Props = {
  src: string;
  poster: string;
  label: string;
  width: number;
  height: number;
  caption?: string;
  className?: string;
};

/** Grow across the whole pin, so the frame never snaps to a hold. */
const GROW_PORTION = 1.0;
/** The small state is 52vw; the base frame is 90vw. */
const START_VW = 0.52;

/**
 * The case-study recording starts small, pins when it reaches the top, and
 * grows with the scroll until it fills 90vw. The whole media frame scales, so
 * the film is the object rather than a window around it.
 *
 * The caption lives inside the sticky stage, against the bottom of the frame:
 * below the block it would only appear after the film had already scrolled
 * away. Because the frame is scaled around its centre, the caption is pulled
 * up by half the lost height so it always hugs the visible edge.
 *
 * The pin distance comes from the element itself (its height minus the
 * viewport), not from a constant that has to be kept in sync with the CSS.
 * Mobile and reduced-motion keep the normal inline video: the CSS never pins.
 */
export default function PinnedVideo({
  src,
  poster,
  label,
  width,
  height,
  caption,
  className,
}: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const captionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const frame = frameRef.current;
    if (!wrap || !frame) return;

    const desktop = window.matchMedia("(min-width: 768px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const update = () => {
      raf = 0;

      const caption = captionRef.current;

      if (!desktop.matches || reduced.matches) {
        frame.style.transform = "";
        if (caption) caption.style.transform = "";
        return;
      }

      const rect = wrap.getBoundingClientRect();
      const distance = Math.max(1, wrap.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / distance));
      const grow = Math.min(1, progress / GROW_PORTION);
      // Smootherstep: zero velocity and zero acceleration at both ends.
      const eased = grow * grow * grow * (grow * (6 * grow - 15) + 10);

      const base = frame.offsetWidth || 1;
      const start = Math.min(1, (window.innerWidth * START_VW) / base);
      const scale = start + (1 - start) * eased;
      frame.style.transform = `scale(${scale})`;

      if (caption) {
        const lost = (frame.offsetHeight * (1 - scale)) / 2;
        caption.style.transform = `translateY(${-lost}px)`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    desktop.addEventListener("change", onScroll);
    reduced.addEventListener("change", onScroll);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      desktop.removeEventListener("change", onScroll);
      reduced.removeEventListener("change", onScroll);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`pinned-video ${className ?? ""}`}>
      <figure className="pinned-video__stage">
        <div ref={frameRef} className="pinned-video__frame">
          <ProjectVideo
            src={src}
            poster={poster}
            label={label}
            width={width}
            height={height}
            style={{ aspectRatio: `${width} / ${height}` }}
            className="block w-full"
          />
        </div>
        {caption ? (
          <figcaption
            ref={captionRef}
            className="pinned-video__caption text-t-14 leading-[1.6] text-warm"
          >
            {caption}
          </figcaption>
        ) : null}
      </figure>
    </div>
  );
}
