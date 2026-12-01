import Line from "@/features/motion/Line";
import TextReveal from "@/features/ui/TextReveal";
import { displaySection } from "@/features/ui/styles";

import TimelineList from "./TimelineList";
import type { TimelineItem } from "./timeline";

type Props = {
  items: readonly TimelineItem[];
};

/**
 * The About timeline's frame: the chapter rule, the label and the count. The
 * list itself owns the scroll behaviour, so it is the one client boundary here.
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

      <TimelineList items={items} />
    </Line>
  );
}