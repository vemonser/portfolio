"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

import TextReveal from "./TextReveal";
import { useLineReveal } from "@/features/motion/use-line-reveal";

export type FieldControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

type Props = {
  id: string;
  label: string;
  /** One message per field; the first error wins. */
  error?: string;
  description?: string;
  /** Offset inside the shared reveal clock, in milliseconds. */
  delay?: number;
  /**
   * A render prop rather than a cloned child: the control keeps its own type
   * (input vs textarea) and the form keeps control of value and events, while
   * the field owns the label, the description and the error association.
   */
  children: (control: FieldControlProps) => ReactNode;
};

/**
 * Label + control + description + error, wired by stable ids. The control is
 * wrapped in `.field__control`, which owns the animated border line
 * (::after). Screen readers get the description and the error through
 * `aria-describedby`; the visible error is in an alert so it is announced when
 * it appears.
 *
 * States live on `.field__control`: `:focus-within` turns the line lime,
 * `data-invalid` turns it lime. The control inside renders border:0 and a
 * transparent background so there is no double border and no layout shift.
 */
export default function Field({
  id,
  label,
  error,
  description,
  delay = 0,
  children,
}: Props) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [description ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");
  const invalid = error ? true : undefined;
  const controlRef = useRef<HTMLDivElement>(null);

  // Draw the control's border line on the same clock as the label reveal, so
  // both arrive together. Hide the line until JS sets it up (no flash of the
  // full border before it draws); reduced motion stays at the final state.
  useLineReveal(controlRef, { delay, duration: 1100 });

  useLayoutEffect(() => {
    const host = controlRef.current;
    if (!host) return;
    if (getComputedStyle(host).position === "static") {
      host.style.position = "relative";
    }
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    host.style.setProperty("--line-p", reduced ? "1" : "0");
  }, []);

  return (
    <div className="flex flex-col gap-[var(--space-1)]">
      <label htmlFor={id} className="ui-label">
        <TextReveal as="span" split="words" delay={delay}>
          {label}
        </TextReveal>
      </label>

      <div
        ref={controlRef}
        className="field__control"
        data-invalid={invalid || undefined}
      >
        {children({
          id,
          "aria-describedby": describedBy || undefined,
          "aria-invalid": invalid,
        })}
      </div>

      {description ? (
        <p id={hintId} className="m-0 text-t-14 leading-[1.6] text-warm">
          {description}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="m-0 text-t-14 leading-[1.6] text-lime"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
