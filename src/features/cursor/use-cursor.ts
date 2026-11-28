"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import gsap from "gsap";

import { isMenuOpen, subscribeMenu } from "@/features/navigation/menu-store";

import { createCursorMotion } from "@/features/cursor/cursor-motion";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const REDUCED = "(prefers-reduced-motion: reduce)";

type CursorState = "default" | "link" | "view" | "hide" | "text";

/**
 * Owns the one cursor lifecycle: fine-pointer gating, the popover layer (so it
 * can sit above the menu dialog), the single delegated pointermove listener,
 * and cleanup. There is no per-component cursor logic and no second cursor.
 */
export function useCursor(): {
  enabled: boolean;
  layerRef: RefObject<HTMLDivElement | null>;
  cursorRef: RefObject<HTMLDivElement | null>;
  labelRef: RefObject<HTMLSpanElement | null>;
} {
  const layerRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(FINE_POINTER);
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const cursor = cursorRef.current;
    const label = labelRef.current;
    const layer = layerRef.current;
    if (!cursor || !label || !layer) return;

    const html = document.documentElement;
    const reduced = window.matchMedia(REDUCED);
    const supportsPopover = typeof layer.showPopover === "function";

    if (supportsPopover) {
      try {
        layer.showPopover();
      } catch {
        // Already open; the menu handler re-shows it.
      }
    }

    html.dataset.cursor = "on";
    html.dataset.cursorState = "default";
    html.dataset.cursorVisible = "false";

    let targetX = -100;
    let targetY = -100;
    let hasPosition = false;
    let state: CursorState = "default";

    const motion = createCursorMotion({ cursor, root: html, reduced });

    const setState = (next: CursorState) => {
      if (next === state) return;
      state = next;
      html.dataset.cursorState = next;
      // Only the VIEW state carries a label.
      label.textContent = next === "view" ? "VIEW" : "";
    };

    const resolveState = (node: Element | null): CursorState => {
      if (!node || node === html) return "default";
      if (node.closest(":disabled, [aria-disabled='true']")) return "hide";

      const tagged = node.closest<HTMLElement>("[data-cursor]:not(html)");
      const value = tagged?.dataset.cursor;
      if (value === "view") return "view";
      if (value === "hide" || value === "hidden") return "hide";
      if (value === "text") return "text";
      if (value === "link") return "link";

      if (node.closest("input, textarea, select, [contenteditable='true']")) {
        return "text";
      }
      if (node.closest("a, button, [role='button'], label[for]")) {
        return "link";
      }
      return "default";
    };

    // The one delegated pointer listener. Hit-testing here (not pointerover
    // per component) keeps every state in one place.
    const updateState = () => {
      if (!hasPosition || html.dataset.cursorVisible !== "true") return;
      setState(resolveState(document.elementFromPoint(targetX, targetY)));
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!hasPosition) hasPosition = true;

      html.dataset.cursorVisible = "true";
      if (!reduced.matches) motion.magnetize(targetX, targetY);
      motion.move(targetX, targetY);
      updateState();
    };

    // A stationary pointer must not keep a state after the page moves under
    // it (hover a card, then scroll): re-run the same hit-test on scroll.
    const onScroll = () => updateState();

    const onLeave = () => {
      motion.releaseMagnets();
      html.dataset.cursorVisible = "false";
    };

    const onVisibility = () => {
      if (document.hidden) onLeave();
    };

    const unsubscribeMenu = subscribeMenu((menuOpen) => {
      if (menuOpen && supportsPopover) {
        try {
          layer.hidePopover();
        } catch {
          // Not open yet.
        }
        try {
          layer.showPopover();
        } catch {
          // Popover unsupported despite the method check.
        }
      }
      if (menuOpen) motion.releaseMagnets();
    });

    if (isMenuOpen() && supportsPopover) {
      try {
        layer.hidePopover();
      } catch {
        // Not shown yet.
      }
      try {
        layer.showPopover();
      } catch {
        // Fall through.
      }
    }

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      unsubscribeMenu();
      gsap.killTweensOf(label);
      motion.destroy();
      if (supportsPopover) {
        try {
          layer.hidePopover();
        } catch {
          // Already hidden.
        }
      }
      delete html.dataset.cursor;
      delete html.dataset.cursorState;
      delete html.dataset.cursorVisible;
      delete html.dataset.cursorMenu;
    };
  }, [enabled]);

  return { enabled, layerRef, cursorRef, labelRef };
}