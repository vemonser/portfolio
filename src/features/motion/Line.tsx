"use client";

import React, { useLayoutEffect, useRef, type ReactNode } from "react";

import { useLineReveal } from "./use-line-reveal";

type Props = {
  /** Host element type (default div). */
  as?: "div" | "section" | "ul" | "ol" | "dl" | "footer" | "header" | "span" | "button" | "p" | "li" | "aside";
  /** Which side the line sits on. "y" draws a top and bottom line. */
  edge?: "top" | "bottom" | "y" | "start";
  /** "line" (single side) or "box" (full border, keeps border-radius). */
  variant?: "line" | "box";
  /** Wait after the reveal clock starts, in milliseconds. */
  delay?: number;
  /** Stagger offset: index * 80ms is added to delay. */
  index?: number;
  /** Override the line colour (defaults to --line-hairline). */
  lineColor?: string;
  /** Override the line width (defaults to 1px). */
  lineWidth?: string;
  /** Which pseudo-element paints the line ("after" default, "before" when
      ::after is already taken, e.g. by an underline). */
  pseudo?: "before" | "after";
  /** overflow:hidden hosts: drop the border, add the width back as padding. */
  overflow?: boolean;
  className?: string;
  children: ReactNode;
  /** Extra HTML attributes forwarded to the host element (aria-*, data-*, id, event handlers). */
  [key: string]: unknown;
};

const TAGS: Record<string, string> = {
  div: "div",
  section: "section",
  ul: "ul",
  ol: "ol",
  dl: "dl",
  footer: "footer",
  header: "header",
  span: "span",
  button: "button",
  p: "p",
  li: "li",
  aside: "aside",
};

const STAGGER_MS = 80;
const DRAW_DURATION_MS = 1100;

/**
 * A bordered host whose line/frame is drawn by the shared reveal clock.
 *
 * Replaces `border-t border-[var(--line-hairline)] ...` (and similar) with a
 * pseudo-element line that animates in on enter. Children stay server
 * rendered; only the host is a client element. The host keeps its outer size
 * (border-width is kept transparent, or replaced by padding on overflow
 * hosts) so there is no layout shift.
 */
export default function Line({
  as = "div",
  edge = "top",
  variant = "line",
  delay = 0,
  index,
  lineColor,
  lineWidth,
  pseudo = "after",
  overflow,
  className,
  children,
  ...rest
}: Props) {
  const hostRef = useRef<HTMLElement | null>(null);
  const Tag: React.ElementType = (TAGS[as] ?? "div") as React.ElementType;

  const effectiveDelay = delay + ((index ?? 0) * STAGGER_MS);

  useLineReveal(hostRef, { delay: effectiveDelay, duration: DRAW_DURATION_MS });

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // position: relative only when the host is static; never override an
    // existing absolute/fixed/sticky positioning.
    if (getComputedStyle(host).position === "static") {
      host.style.position = "relative";
    }

    // JS sets up the element: hide the line until it draws. CSS default stays
    // 1 so SSR and no-JS visitors still see the border. With reduced motion
    // leave it at 1 (final state) so nothing flashes before it draws.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    host.style.setProperty("--line-p", reduced ? "1" : "0");
    if (lineColor) {
      host.style.setProperty("--line-color", lineColor);
    }
    if (lineWidth) {
      host.style.setProperty("--line-w", lineWidth);
    }

    if (overflow) {
      // Clip-safe: drop the border, add the width back as padding so the
      // outer size is unchanged, and paint the pseudo at inset: 0.
      host.style.border = "0";
      const lineW = "var(--line-w)";
      host.style.paddingBlockStart = lineW;
      host.style.paddingBlockEnd = lineW;
      host.style.paddingInlineStart = lineW;
      host.style.paddingInlineEnd = lineW;
    } else {
      // Keep the border width (no layout shift), make it transparent, and let
      // the pseudo paint over the old border box.
      host.style.borderColor = "transparent";
    }
  }, [lineColor, lineWidth, overflow]);

  return (
    <Tag
      ref={hostRef as unknown}
      {...rest}
      className={`line-host line-${variant} edge-${edge}${
        pseudo === "before" ? " line-pseudo-before" : ""
      }${overflow ? " line-overflow" : ""}${
        className ? ` ${className}` : ""
      }`}
    >
      {children}
    </Tag>
  );
}
