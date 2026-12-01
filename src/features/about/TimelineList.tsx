"use client";

import Image from "next/image";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import ImageReveal from "@/features/ui/ImageReveal";
import LinkLine from "@/features/ui/LinkLine";
import TextReveal from "@/features/ui/TextReveal";

import type { TimelineItem } from "./timeline";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  items: readonly TimelineItem[];
};

/**
 * The timeline's scroll behaviour.
 *
 * The rail is a static hairline track with a lime fill inside it. It starts at
 * the first dot's centre and ends at the last dot's centre, so it never runs
 * past the final entry.
 *
 * One ScrollTrigger owns the scroll: the fill's `scaleY` is scrubbed 1:1
 * against it, and the same progress paints the dots. Deriving both from one
 * value is what keeps them in step — a per-dot trigger would fire on the
 * viewport midline while the fill is normalised to the shorter track, and the
 * two would drift apart the further down the list you go.
 *
 * A dot is filled once the fill's leading edge reaches its centre, so the
 * first dot is lit from the start and each one empties again when the scroll
 * comes back up.
 */
export default function TimelineList({ items }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const trackRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const list = listRef.current;
      const track = trackRef.current;
      const fill = fillRef.current;
      if (!list || !track || !fill) return;

      const dots = Array.from(
        list.querySelectorAll<HTMLElement>("[data-timeline-node]"),
      );

      // A node is an opaque disc: the same 30% as --line-strong, composited on
      // the page, so the rail behind it never shows through. Reached nodes
      // take the lime. Both are inline because the utilities layer would
      // otherwise beat a rule in the components layer.
      const PASSED = "var(--color-lime)";
      const PENDING = "color-mix(in srgb, var(--color-bone) 30%, var(--color-black))";

      // Dot centres, in list-relative pixels. Cached on measure: they only
      // move when the rows resize, so the scroll handler does no layout reads.
      let centres: number[] = [];
      let progress = 0;

      const paint = () => {
        const start = Number.parseFloat(track.style.top) || 0;
        const height = Number.parseFloat(track.style.height) || 0;
        const edge = start + progress * height;

        dots.forEach((dot, index) => {
          const centre = centres[index];
          const passed = centre !== undefined && centre <= edge + 0.5;
          dot.dataset.passed = passed ? "true" : "false";
          dot.style.backgroundColor = passed ? PASSED : PENDING;
          dot.style.borderColor = passed ? PASSED : PENDING;
        });
      };

      const measure = () => {
        const first = dots[0];
        const last = dots[dots.length - 1];
        if (!first || !last) return;

        const listTop = list.getBoundingClientRect().top;
        const a = first.getBoundingClientRect();
        const b = last.getBoundingClientRect();
        if (a.height === 0 || b.height === 0) return;

        const start = a.top + a.height / 2 - listTop;
        track.style.top = `${start}px`;
        track.style.height = `${b.top + b.height / 2 - listTop - start}px`;

        centres = dots.map((dot) => {
          const rect = dot.getBoundingClientRect();
          return rect.top + rect.height / 2 - listTop;
        });

        paint();
      };

      const observer = new ResizeObserver(() => {
        measure();
        ScrollTrigger.refresh();
      });

      measure();

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(fill, { scaleY: 1 });
        dots.forEach((dot) => {
          dot.dataset.passed = "true";
        });
        return () => observer.disconnect();
      }

      // The resting state is "everything reached"; take it back before paint.
      dots.forEach((dot) => {
        dot.dataset.passed = "false";
      });

      gsap.fromTo(
        fill,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: list,
            start: "top center",
            end: "bottom center",
            scrub: true,
            onUpdate: (self) => {
              progress = self.progress;
              paint();
            },
          },
        },
      );

      // p = 0 until the list reaches the midline: the first dot is lit.
      paint();
      observer.observe(list);

      return () => observer.disconnect();
    },
    { scope: listRef, dependencies: [items.length] },
  );

  return (
    <ol
      ref={listRef}
      className="relative m-0 mt-[var(--space-4)] grid list-none gap-0 p-0 md:mt-[var(--space-5)]"
    >
      {/*
        The rail. The outer span is the track and owns the centring; the inner
        span is the fill, so GSAP can scale it without touching the translate
        that keeps it on the section's midline.
      */}
      <span
        ref={trackRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 start-1/2 hidden w-px -translate-x-1/2 bg-[var(--line-hairline)] md:block"
      >
        <span
          ref={fillRef}
          data-timeline-fill=""
          className="absolute inset-0 origin-top bg-lime"
        />
      </span>

      {items.map((item, index) => {
        const yearFirst = index % 2 === 0;

        return (
          <li
            key={`${item.kind}-${item.title}-${index}`}
            className="grid gap-[var(--space-1)] border-t py-[var(--space-4)] first:border-t-0 md:grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)] md:items-start md:gap-[var(--space-3)] md:border-t-0 md:py-[var(--space-5)]"
          >
            <span
              data-timeline-year=""
              className={`font-display text-h2 font-semibold leading-none text-bone ${
                yearFirst
                  ? "md:col-start-1 md:row-start-1 md:text-end"
                  : "md:col-start-3 md:row-start-1"
              }`}
            >
              <TextReveal as="span" split="words">
                {item.period}
              </TextReveal>
            </span>

            <span
              aria-hidden="true"
              data-timeline-node=""
              className="hidden h-[var(--size-node)] w-[var(--size-node)] rounded-full border border-lime bg-lime transition-colors duration-[var(--dur-fast)] ease-[var(--ease-editorial)] md:col-start-2 md:row-start-1 md:mt-[1.4rem] md:block md:justify-self-center"
            />

            <div
              className={`flex flex-col gap-[var(--space-1)] ${
                yearFirst
                  ? "md:col-start-3 md:row-start-1"
                  : "md:col-start-1 md:row-start-1 md:items-end md:text-end"
              }`}
            >
              <TextReveal
                as="h3"
                className="m-0 font-display text-title-sm font-semibold"
              >
                {item.org ? `${item.title} · ${item.org}` : item.title}
              </TextReveal>

              <TextReveal
                as="p"
                className="m-0 max-w-[var(--measure-body)] text-body text-fg-muted"
              >
                {item.summary}
              </TextReveal>

              {item.image ? (
                <ImageReveal
                  threshold={0.65}
                  className="mt-[var(--space-1)]"
                  frameClassName="aspect-[16/10] w-full border border-[var(--line-hairline)]"
                >
                  <Image
                    src={item.image}
                    alt={item.imageAlt ?? item.title}
                    fill
                    sizes="(min-width: 768px) 45vw, 100vw"
                    className="object-cover"
                  />
                </ImageReveal>
              ) : null}

              {item.href ? (
                <LinkLine
                  href={item.href}
                  ariaLabel={`${item.title} case study`}
                  className="mt-[var(--space-1)] inline-flex min-h-11 items-center text-t-16"
                >
                  View case study
                </LinkLine>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}