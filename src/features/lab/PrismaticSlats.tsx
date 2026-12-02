"use client";

import { useEffect, useRef } from "react";

import type { PrismaticScene } from "@/features/hero-scene/prismatic/scene";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** WebGL 2 is required for the half-float render targets the field uses. */
function hasWebGL2(): boolean {
  try {
    const probe = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && probe.getContext("webgl2"));
  } catch {
    return false;
  }
}

/**
 * Prismatic Slats background: coloured liquid refracted through fluted glass.
 *
 * A faithful, dependency-free clone of the React Bits Pro component of the same
 * name, drawn over the site's own GPU Navier–Stokes solver. The canvas fills
 * its section (the hero's `.hero-scene` box); the headline and note are real
 * DOM above it. The scene is dynamic-imported so three.js stays out of the
 * first client graph, exactly like the production hero's canvas. If WebGL never
 * starts, the hero's CSS gradient is the fallback.
 */
export default function PrismaticSlats() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest<HTMLElement>("section") ?? canvas?.parentElement;
    if (!canvas || !section) return;

    // No WebGL 2: the CSS gradient is the whole background. Never build a
    // renderer that cannot draw.
    if (!hasWebGL2()) {
      canvas.dataset.motion = "off";
      return () => {
        delete canvas.dataset.motion;
      };
    }

    let disposed = false;
    let scene: PrismaticScene | null = null;
    const cleanups: Array<() => void> = [];

    const reduced = window.matchMedia(REDUCED);
    const frozen = reduced.matches;
    let visible = true;

    // One place decides whether the field runs. Reduced motion always keeps the
    // still poster; otherwise the loop runs only while the hero is on screen and
    // the tab is visible, so a hidden tab or a scrolled-away hero costs no GPU.
    const sync = () => {
      if (reduced.matches) {
        scene?.stop();
        canvas.dataset.motion = "frozen";
        return;
      }
      if (visible && !document.hidden) {
        scene?.start();
        canvas.dataset.motion = "live";
      } else {
        scene?.stop();
        canvas.dataset.motion = "paused";
      }
    };

    const toUv = (event: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) / rect.width,
        y: 1 - (event.clientY - rect.top) / rect.height,
      };
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const point = toUv(event);
      scene?.setPointer(point.x, point.y);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => window.removeEventListener("pointermove", onMove));

    void import("@/features/hero-scene/prismatic/scene")
      .then(({ createPrismaticScene }) => {
        if (disposed) return;
        scene = createPrismaticScene({
          canvas,
          section,
          poster: frozen ? 2.4 : null,
          onContextLost: () => {
            if (!disposed) canvas.dataset.motion = "lost";
          },
        });
        sync();
      })
      .catch(() => {
        // No WebGL: leave the CSS gradient showing through.
        if (!disposed) canvas.dataset.motion = "off";
      });

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0 },
    );
    observer.observe(section);
    cleanups.push(() => observer.disconnect());

    const onVisibility = () => sync();
    document.addEventListener("visibilitychange", onVisibility);
    cleanups.push(() =>
      document.removeEventListener("visibilitychange", onVisibility),
    );

    reduced.addEventListener("change", sync);
    cleanups.push(() => reduced.removeEventListener("change", sync));

    return () => {
      disposed = true;
      cleanups.forEach((cleanup) => cleanup());
      scene?.dispose();
      scene = null;
      delete canvas.dataset.motion;
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-scene" aria-hidden="true" />;
}