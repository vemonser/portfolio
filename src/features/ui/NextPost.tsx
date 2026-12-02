"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";

import TextReveal from "./TextReveal";
import { useLineReveal } from "@/features/motion/use-line-reveal";

type Props = {
  slug: string;
  title: string;
  readingMinutes: number;
  label: string;
};

/**
 * The post's closing chapter, mirroring NextProject: the next post at full
 * width as one link, with the arrow pointing forward. Reduced motion leaves the
 * top rule at its final state.
 */
export default function NextPost({ slug, title, readingMinutes, label }: Props) {
  const linkRef = useRef<HTMLAnchorElement>(null);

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
      href={`/blog/${slug}`}
      data-cursor="view"
      className="group line-host inset-s-0 edge-top link-line border-[#2f2d2c]! line-pseudo-before border-t pb-6 pt-12 no-underline"
      transitionTypes={["nav-forward"]}
    >
      <span className="ui-label">
        <TextReveal as="span" split="words">
          {label}
        </TextReveal>
      </span>

      <span className="mt-6 flex flex-wrap items-center justify-between gap-6">
        <TextReveal
          as="span"
          split="words"
          className="font-display text-display-2 font-semibold uppercase transition-colors duration-[var(--dur-base)] group-hover:text-lime"
        >
          {title}
        </TextReveal>

        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-bone/20 transition-[transform,background-color,border-color] duration-[var(--dur-base)] ease-[var(--ease-editorial)] group-hover:border-lime group-hover:bg-lime group-hover:text-ink"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            <path d="M4 12h15M13 6l6 6-6 6" />
          </svg>
        </span>
      </span>

      <span className="mt-4 block font-label text-t-14 uppercase tracking-[var(--track)] text-warm">
        {readingMinutes} min read
      </span>
    </Link>
  );
}