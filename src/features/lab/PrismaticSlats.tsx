"use client";

import { useEffect, useRef } from "react";

import type { PrismaticScene } from "@/features/hero-scene/prismatic/scene";

const REDUCED = "(prefers-reduced-motion: reduce)";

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

    let disposed = false;
    let scene: PrismaticScene | null = null;
    const cleanups: Array<() => void> = [];

    const reduced = window.matchMedia(REDUCED);
    const frozen = reduced.matches;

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
          poster: frozen ? 0.35 : null,
          onContextLost: () => {
            if (!disposed) canvas.dataset.motion = "lost";
          },
        });
        canvas.dataset.motion = frozen ? "frozen" : "live";
        if (!frozen) scene.start();
      })
      .catch(() => {
        // No WebGL: leave the CSS gradient showing through.
        if (!disposed) canvas.dataset.motion = "off";
      });

    const onReducedChange = () => {
      if (reduced.matches) {
        scene?.stop();
        canvas.dataset.motion = "frozen";
      } else {
        scene?.start();
        canvas.dataset.motion = "live";
      }
    };
    reduced.addEventListener("change", onReducedChange);
    cleanups.push(() =>
      reduced.removeEventListener("change", onReducedChange),
    );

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