import type { ReactNode } from "react";

import TextReveal from "./TextReveal";
import { formatNumber } from "./editorial";

type Props = {
  /** Zero-based chapter position, rendered one-based. Omit on a repeat. */
  index?: number;
  children: ReactNode;
};

/**
 * The chapter opener: a two-digit index and its label, set in the label face.
 * The number is decorative — the label alone carries meaning — but it is the
 * page's rhythm device, so it must not be a generic bullet.
 *
 * The chapter number is a stable identity, not a per-page counter: Intro is
 * 01, Work 02, About 03, Contact 04, on whatever page they appear. The closing
 * Contact block is a repeat of the Contact chapter, so it omits the number and
 * reads as the same place rather than a new chapter.
 */
export default function ChapterLabel({ index, children }: Props) {
  return (
    <p className="chapter-label">
      {typeof index === "number" ? (
        <>
          <span className="chapter-label__index" aria-hidden="true">
            {formatNumber(index + 1, { pad: 2 })}
          </span>
          <span className="chapter-label__rule" aria-hidden="true" />
        </>
      ) : null}
      <TextReveal as="span" split="words">
        {children}
      </TextReveal>
    </p>
  );
}
