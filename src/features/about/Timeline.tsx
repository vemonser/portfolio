import Line from "@/features/motion/Line";
import LinkLine from "@/features/ui/LinkLine";
import TextReveal from "@/features/ui/TextReveal";
import { displaySection } from "@/features/ui/styles";

import type { TimelineItem } from "./timeline";

type Props = {
  items: readonly TimelineItem[];
};

/**
 * The About timeline: one drawn rail, one node per entry, a mono period column
 * and the role or project beside it. Project entries carry a case-study link;
 * work entries have no URL, so none is invented.
 *
 * The rail is the existing `Line` primitive on its start edge, so it draws with
 * the same reveal clock as every other rule on the site. The node sits in the
 * ol's start padding: `ps-[var(--space-3)]` is 24px, the 7px dot is offset
 * `-1.75rem` so its centre lands on the 1px border, and `z-10` keeps the dot
 * above the rail pseudo-element painted by `Line`.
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

      <Line
        as="ol"
        edge="start"
        className="m-0 mt-[var(--space-5)] grid list-none gap-0 border-s p-0 ps-[var(--space-3)]"
      >
        {items.map((item, index) => (
          <li
            key={`${item.kind}-${item.title}-${index}`}
            className="relative grid gap-[var(--space-1)] py-[var(--space-3)] md:grid-cols-[11rem_minmax(0,1fr)] md:gap-[var(--space-5)]"
          >
            <span
              aria-hidden="true"
              data-timeline-node=""
              className={`absolute start-[-1.75rem] top-[1.95rem] z-10 h-[7px] w-[7px] rounded-full ${
                index === 0 ? "bg-lime" : "bg-bone/40"
              }`}
            />

            <TextReveal
              as="span"
              split="words"
              className="font-label text-t-14 uppercase tracking-[var(--track)] text-warm"
            >
              {item.period}
            </TextReveal>

            <div>
              <TextReveal
                as="h3"
                className="m-0 font-display text-title font-semibold"
              >
                {item.org ? `${item.title} · ${item.org}` : item.title}
              </TextReveal>
              <TextReveal
                as="p"
                className="m-0 mt-[var(--space-1)] max-w-[var(--measure-body)] text-body text-fg-muted"
              >
                {item.summary}
              </TextReveal>
              {item.href ? (
                <LinkLine
                  href={item.href}
                  ariaLabel={`${item.title} case study`}
                  className="mt-[var(--space-2)] inline-flex min-h-11 items-center text-t-16"
                >
                  View case study
                </LinkLine>
              ) : null}
            </div>
          </li>
        ))}
      </Line>
    </Line>
  );
}
