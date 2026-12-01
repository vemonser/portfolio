import type { ReactNode } from "react";

import Line from "@/features/motion/Line";

type Props = {
  /** Hostname shown in the address bar, e.g. "anomcreative.com". */
  address: string;
  children: ReactNode;
  className?: string;
};

/**
 * A browser chrome shell. The child brings its own aspect ratio; the frame
 * clips whatever the child renders, including the parallax crop.
 *
 * The chrome is deliberately quiet: a hairline edge, a short bar, a small
 * address pill. The capture is the subject; the frame only says "this is a
 * site".
 */
export default function BrowserFrame({
  address,
  children,
  className,
}: Props) {
  return (
    <Line
      as="div"
      variant="box"
      overflow
      className={`browser-frame overflow-hidden rounded-[var(--radius-media)] border bg-[var(--surface-raised)]${
        className ? ` ${className}` : ""
      }`}
    >
      <div className="flex h-7 items-center gap-[var(--space-2)] border-b border-[var(--line-hairline)] px-[var(--space-2)] md:h-8 md:px-[var(--space-3)]">
        <span aria-hidden="true" className="flex shrink-0 gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-bone/15" />
          <span className="h-1.5 w-1.5 rounded-full bg-bone/15" />
          <span className="h-1.5 w-1.5 rounded-full bg-bone/15" />
        </span>
        <span
          className="browser-frame__address mx-auto max-w-[55%] truncate rounded-full bg-bone/5 px-[var(--space-2)] py-[0.16rem] font-label text-t-12 tracking-[var(--track-compact)] text-warm"
          dir="ltr"
        >
          {address}
        </span>
        <span aria-hidden="true" className="w-[2.6rem] shrink-0" />
      </div>
      <div className="relative overflow-hidden">{children}</div>
    </Line>
  );
}
