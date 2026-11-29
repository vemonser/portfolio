"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

import { setupTextReveal, type TextSplit } from "@/features/motion/text-reveal";

type Props = {
  children: ReactNode;
  className?: string;
  id?: string;
  /** Lines for prose, words for display type. Chosen by tag by default. */
  split?: TextSplit;
  /** Stagger between units, in milliseconds. */
  stagger?: number;
  /** Offset inside the shared 1200ms reveal clock. */
  delay?: number;
  /** Optional native title, used by clamped captions. */
  title?: string;
  /** Opt-in magnetic emphasis state for selected paragraphs. */
  cursor?: "emphasis";
  as?: "p" | "h1" | "h2" | "h3" | "h4" | "span" | "div" | "li";
};

const WORD_TAGS = new Set(["h1", "h2", "h3"]);

/**
 * Reveals its text from below a mask the first time it reaches the viewport.
 *
 * The split happens in a layout effect, before the browser paints, so the
 * empty mask is the first thing the reader sees rather than an unsplit block.
 * The shared reveal clock keeps the rise parked under the loader and moves it
 * with the route curtain's retracting edge.
 */
export default function TextReveal({
  children,
  className,
  id,
  split,
  stagger,
  delay = 140,
  title,
  cursor,
  as: Tag = "p",
}: Props) {
  const ref = useRef<HTMLElement>(null);

  // Only string/number children can change the split. Element children keep
  // their own identity, so depending on them would re-split on every render.
  const contentKey =
    typeof children === "string" || typeof children === "number"
      ? String(children)
      : null;

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;

    const kind = split ?? (WORD_TAGS.has(Tag) ? "words" : "lines");
    return setupTextReveal(node, { split: kind, stagger, delay });
  }, [contentKey, split, stagger, delay, Tag]);

  return (
    <Tag
      ref={ref as never}
      id={id}
      title={title}
      data-cursor={cursor}
      data-reveal-delay={delay}
      className={className ? `text-reveal ${className}` : "text-reveal"}
    >
      {children}
    </Tag>
  );
}
