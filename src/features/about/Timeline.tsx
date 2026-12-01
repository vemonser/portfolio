import Image from "next/image";

import Line from "@/features/motion/Line";
import LinkLine from "@/features/ui/LinkLine";
import TextReveal from "@/features/ui/TextReveal";
import { displaySection } from "@/features/ui/styles";

import type { TimelineItem } from "./timeline";

type Props = {
  items: readonly TimelineItem[];
};

/**
 * The About timeline: a centred rail with the entry on alternating sides.
 *
 * On desktop the row is a three-track grid — block, rail, block — and the year
 * and the content swap tracks on every other entry, so the eye zig-zags down
 * the rail. The rail is one `Line` on its start edge, parked at the row's
 * midpoint, so it draws with the same reveal clock as every other rule here.
 *
 * Below `md` there is no room for two columns: the zig-zag collapses to one
 * column, the rail is dropped, and a hairline separates the years, which still
 * carry the sequence on their own.
 */
export default function Timeline({ items }: Props) {
  if (items.length === 0) return null;

  return (
    <Line
      as="section"
      edge="top"
      aria-labelledby="timeline-title"
      data-section="timeline"
      className="mt-[var(--space-8)] border-t pt-[var(--space-3)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-[var(--space-3)]">
        <TextReveal id="timeline-title" as="h2" className={displaySection}>
          Timeline
        </TextReveal>
        <span className="font-label text-t-14 uppercase tracking-[var(--track)] text-warm">
          {String(items.length).padStart(2, "0")}
        </span>
      </div>

      <ol className="relative m-0 mt-[var(--space-4)] grid list-none gap-0 p-0 md:mt-[var(--space-5)]">
        {/*
          The rail. `Line` paints its start edge just outside the host's own
          inline-start border box, so a zero-width host parked at the row's
          midpoint draws the line down the centre of the section.
        */}
        <Line
          as="div"
          edge="start"
          aria-hidden="true"
          data-timeline-rail=""
          className="pointer-events-none absolute inset-y-0 start-1/2 hidden w-px md:block"
        >
          {null}
        </Line>

        {items.map((item, index) => {
          const yearFirst = index % 2 === 0;

          return (
            <li
              key={`${item.kind}-${item.title}-${index}`}
              className="grid gap-[var(--space-1)] border-t py-[var(--space-4)] first:border-t-0 md:grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)] md:items-start md:gap-[var(--space-3)] md:border-t-0 md:py-[var(--space-5)]"
            >
              <span
                data-timeline-year=""
                className={`font-display text-display-2 font-semibold leading-none text-bone ${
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
                className={`hidden h-[7px] w-[7px] rounded-full md:col-start-2 md:row-start-1 md:mt-[1.1rem] md:block md:justify-self-center ${
                  index === 0 ? "bg-lime" : "bg-bone/40"
                }`}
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
                  className="m-0 font-display text-body font-semibold"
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
                  <div className="relative mt-[var(--space-1)] aspect-[16/10] w-full overflow-hidden border border-[var(--line-hairline)]">
                    <Image
                      src={item.image}
                      alt={item.imageAlt ?? item.title}
                      fill
                      sizes="(min-width: 768px) 45vw, 100vw"
                      className="object-cover"
                    />
                  </div>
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
    </Line>
  );
}
