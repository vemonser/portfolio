"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";

import type { Project } from "@/content/projects/types";

import TextReveal from "./TextReveal";
import { useLineReveal } from "@/features/motion/use-line-reveal";

type Props = {
  project: Project;
  label: string;
};

/**
 * The case study's closing chapter: the next project, at full width, as one
 * link. The unified cursor reads `data-cursor="view"` and grows green with a
 * VIEW label, like the project cards. The title sits on the left and "Visit
 * site" at the end on the right.
 *
 * The top border is an animated line drawn on `::before` (the `::after`
 * pseudo is taken by the underline). The link is the host itself — it is not
 * wrapped — so `next/link` keeps its navigation behaviour.
 */
export default function NextProject({ project, label }: Props) {
  const linkRef = useRef<HTMLAnchorElement>(null);

  // Draw the top border line on the shared reveal clock. --line-p starts at 0
  // (line hidden) and is tweened to 1 on enter; reduced motion leaves it at 1.
  useLineReveal(linkRef);
  useLayoutEffect(() => {
    const host = linkRef.current;
    if (!host) return;
    if (getComputedStyle(host).position === "static") {
      host.style.position = "relative";
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    host.style.setProperty("--line-p", reduced ? "1" : "0");
  }, []);

  return (
    <Link
      ref={linkRef}
      href={`/work/${project.slug}`}
      data-next-project
      data-cursor="view"
      className="next-project group block line-host line-line edge-top line-pseudo-before border-t pb-[var(--space-3)] pt-[var(--space-4)] no-underline"
      transitionTypes={["nav-forward"]}
    >
      <span className="ui-label">
        <TextReveal as="span" split="words">
          {label}
        </TextReveal>
      </span>

      <span className="mt-[var(--space-3)] flex flex-wrap items-end justify-between gap-[var(--space-3)]">
        <TextReveal
          as="span"
          split="words"
          className="font-display text-display-2 font-semibold uppercase transition-colors duration-[var(--dur-base)] group-hover:text-lime"
        >
          {project.title}
        </TextReveal>

        <TextReveal
          as="span"
          split="words"
          className="font-label text-t-12 uppercase tracking-[var(--track-compact)] text-fg-muted transition-colors duration-[var(--dur-base)] group-hover:text-lime"
        >
          Visit site
        </TextReveal>
      </span>

      <span className="mt-[var(--space-2)] block font-label text-t-14 uppercase tracking-[var(--track)] text-warm">
        {project.role} · {project.year}
      </span>
    </Link>
  );
}