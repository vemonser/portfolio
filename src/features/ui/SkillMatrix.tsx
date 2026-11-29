import { displaySection } from "./styles";
import TextReveal from "./TextReveal";
import { formatNumber } from "./editorial";
import Line from "@/features/motion/Line";

type SkillGroup = { title: string; body: string };

type Props = {
  groups: ReadonlyArray<SkillGroup>;
  label: string;
};

/**
 * The capability matrix: rows and rules, never rounded cards. Two columns, and
 * the last row spans the break so the grid is deliberately interrupted rather
 * than tiled.
 *
 * Each row's top border is an animated line; rows stagger by 80ms so they do
 * not all draw at once.
 */
export default function SkillMatrix({ groups, label }: Props) {
  return (
    <Line
      as="section"
      edge="top"
      aria-labelledby="capabilities-title"
      data-section="capabilities"
      className="border-t pt-[var(--space-3)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-[var(--space-3)]">
        <TextReveal id="capabilities-title" as="h2" className={displaySection}>
          {label}
        </TextReveal>
      </div>

      <ul className="m-0 mt-[var(--space-5)] grid list-none gap-0 p-0 md:grid-cols-2 md:gap-x-[var(--space-6)]">
        {groups.map((group, index) => (
          <Line
            as="li"
            edge="top"
            index={index}
            key={group.title}
            className="border-t py-[var(--space-3)]"
          >
            <div className="flex items-baseline gap-[var(--space-2)]">
              <span className="font-label text-t-14 tracking-[var(--track)] text-warm">
                {formatNumber(index + 1, { pad: 2 })}
              </span>
              <h3 className="m-0 font-display text-title font-semibold">
                <TextReveal as="span" split="words">
                  {group.title}
                </TextReveal>
              </h3>
            </div>

            <TextReveal as="p" className="m-0 mt-[var(--space-1)] max-w-[42ch] leading-[1.7] text-fg-muted">
              {group.body}
            </TextReveal>
          </Line>
        ))}
      </ul>
    </Line>
  );
}
