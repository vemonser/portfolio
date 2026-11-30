"use client";

import type { ReactNode } from "react";

import Line from "@/features/motion/Line";

type Props = {
  kind: "success" | "error" | "info";
  children: ReactNode;
};

/**
 * Form feedback styling. The ContactForm owns a persistent live-region wrapper
 * so the announcement happens when the content changes, not when a pre-filled
 * alert node is inserted. `data-form-status` remains the stable test hook.
 *
 * The leading edge is an animated line drawn on `::after` (edge="start").
 * Its colour is driven by the `kind` prop (lime for errors, forest otherwise)
 * through `--line-color`; the text colour follows the same rule.
 */
export default function StatusMessage({ kind, children }: Props) {
  const error = kind === "error";
  const lineColor = error ? "var(--color-lime)" : "var(--color-forest)";

  return (
    <Line
      as="p"
      edge="start"
      lineColor={lineColor}
      lineWidth="2px"
      data-form-status={kind}
      className={`m-0 flex flex-wrap border-s-2 items-baseline gap-x-[var(--space-1)] gap-y-[var(--space-1)] ps-[var(--space-2)] text-t-16 leading-[1.65] ${
        error ? "text-bone" : "text-fg"
      }`}
    >
      {children}
    </Line>
  );
}
