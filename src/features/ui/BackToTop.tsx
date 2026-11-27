"use client";

import { useEffect, useState } from "react";

import { getLenis } from "@/features/scroll/lenis-store";

/**
 * Back-to-top. Two forms:
 *   - inline (default in the footer meta row): a quiet text button, always
 *     present, that eases the page back to the top.
 *   - floating: hidden at the top of the page, fades in past ~600px. Kept for
 *     any caller that wants the corner affordance.
 *
 * A click eases the page back through Lenis when it owns the scroll, or native
 * smooth scroll otherwise.
 */
const SHOW_AFTER = 600;

export default function BackToTop({ inline = false }: { inline?: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (inline) return;
    let scheduled = 0;
    const measure = () => {
      scheduled = 0;
      setVisible(window.scrollY > SHOW_AFTER);
    };
    const onScroll = () => {
      if (scheduled) return;
      scheduled = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scheduled) cancelAnimationFrame(scheduled);
    };
  }, [inline]);

  const toTop = () => {
    const lenis = getLenis();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis && !reduced) {
      lenis.scrollTo(0, { duration: 1.4 });
    } else {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }
  };

  if (inline) {
    return (
      <button
        type="button"
        onClick={toTop}
        className="inline-flex min-h-11 items-center gap-[var(--space-1)] text-t-16 text-fg-muted transition-colors hover:text-lime"
      >
        Back to top <span aria-hidden="true">↑</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="back-to-top"
      data-visible={visible ? "true" : "false"}
      aria-hidden={visible ? undefined : true}
      tabIndex={visible ? 0 : -1}
      aria-label="Back to top"
      onClick={toTop}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
        <path
          d="M12 19V5M6 11l6-6 6 6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}