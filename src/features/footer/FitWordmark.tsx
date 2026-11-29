"use client";

import { useEffect, useRef } from "react";

import Line from "@/features/motion/Line";

/**
 * The footer name as fit-text: the font-size is solved so the word's ink width
 * equals the content column exactly at every width. Measured rather than
 * clamped, so there is never a right-hand gap or a clipped letter. Two solve
 * passes account for the letter-spacing scaling with the size.
 */
export default function FitWordmark({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const fit = () => {
      const width = el.clientWidth;
      if (!width) return;

      const range = document.createRange();
      range.selectNodeContents(el);

      el.style.fontSize = "100px";
      let ink = range.getBoundingClientRect().width;
      if (!ink) return;

      let size = (100 * width) / ink;
      el.style.fontSize = `${size}px`;

      for (let pass = 0; pass < 3; pass += 1) {
        ink = range.getBoundingClientRect().width;
        if (!ink || Math.abs(ink - width) < 0.4) break;
        size *= width / ink;
        el.style.fontSize = `${size}px`;
      }
    };

    fit();
    document.fonts?.ready.then(fit, fit);

    // Observe the column, not the word: changing the size changes the word's
    // height but never the line's width, so this cannot feed back.
    const parent = el.parentElement;
    const observer = parent ? new ResizeObserver(fit) : null;
    if (parent && observer) observer.observe(parent);

    return () => observer?.disconnect();
  }, []);

  return (
    <Line as="div" edge="top" className="border-t mt-[var(--space-6)] pt-[var(--space-3)]">
      <p ref={ref} className="footer-wordmark m-0">
        {children}
      </p>
    </Line>
  );
}