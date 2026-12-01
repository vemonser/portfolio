import type { ProjectBlock } from "@/content/projects/types";
import { formatNumber } from "@/features/ui/editorial";
import TextReveal from "@/features/ui/TextReveal";

import MediaBlock from "./MediaBlock";

type Props = {
  blocks: ProjectBlock[];
  title: string;
  url?: string;
  className?: string;
};

function TextBeat({
  heading,
  body,
  index,
}: {
  heading: string;
  body: string;
  index: number;
}) {
  return (
    <section className="case-text">
      <span className="font-label text-t-14 tracking-[var(--track)] text-warm">
        {formatNumber(index, { pad: 2 })}
      </span>

      <TextReveal
        as="h2"
        className="mb-[0.9rem] mt-[var(--space-2)] font-display text-display-3 font-semibold uppercase"
      >
        {heading}
      </TextReveal>

      <TextReveal as="p" className="m-0 text-body leading-[1.8] text-fg-muted">
        {body}
      </TextReveal>
    </section>
  );
}

/**
 * The case-study stream: one ordered column where prose and media alternate by
 * position. A block owns its own layout, so the page never decides that all
 * text comes first and all captures after it.
 */
export default function ProjectMediaStream({
  blocks,
  title,
  url,
  className,
}: Props) {
  // Prose beats are numbered in reading order; media blocks do not consume a
  // number. Built once, before the render returns, so the map below is pure.
  const beats = new Map<number, number>();
  blocks.forEach((block, i) => {
    if (block.kind === "text" || block.kind === "split") {
      beats.set(i, beats.size + 1);
    }
  });

  return (
    <div className={`case-stream ${className ?? ""}`}>
      {blocks.map((block, i) => {
        if (block.kind === "text") {
          return (
            <TextBeat
              key={i}
              index={beats.get(i) ?? 0}
              heading={block.heading}
              body={block.body}
            />
          );
        }

        if (block.kind === "split") {
          const side = block.side ?? "end";

          return (
            <div key={i} className={`case-split case-split--${side}`}>
              <div className="case-split__media">
                <MediaBlock
                  block={block.media}
                  title={title}
                  url={url}
                  priority={i === 0}
                />
              </div>
              <div className="case-split__text">
                <TextBeat
                  index={beats.get(i) ?? 0}
                  heading={block.heading}
                  body={block.body}
                />
              </div>
            </div>
          );
        }

        return (
          <MediaBlock
            key={i}
            block={block.media}
            title={title}
            url={url}
            layout={block.layout}
            priority={i === 0}
          />
        );
      })}
    </div>
  );
}
