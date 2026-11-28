"use client";

import { useCursor } from "@/features/cursor/use-cursor";

import "./cursor.css";

/**
 * The site-wide cursor. One white difference dot at the root; the only state
 * that leaves difference is the lime VIEW disc on project cards. The label is
 * a child of the dot but counter-scaled, so it stays 14px while the dot grows.
 */
export default function Cursor() {
  const { enabled, layerRef, cursorRef, labelRef } = useCursor();

  if (!enabled) return null;

  return (
    <div
      ref={layerRef}
      className="cursor"
      popover="manual"
      aria-hidden="true"
    >
      <div ref={cursorRef} className="cursor__dot">
        <span className="cursor__disc">
          <span ref={labelRef} className="cursor__label" />
        </span>
      </div>
    </div>
  );
}