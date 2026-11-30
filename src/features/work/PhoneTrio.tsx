import Image from "next/image";

import ImageReveal from "@/features/ui/ImageReveal";

type Props = {
  srcs: string[];
  alts: string[];
  className?: string;
};

/**
 * Mobile screens, side by side, no bezel: just the image in a simple
 * rounded clip. The group wraps and centres; sizes are clamped so the
 * row fits inside the viewport instead of overflowing it.
 */
export default function PhoneTrio({ srcs, alts, className }: Props) {
  return (
    <div
      className={`phone-trio flex flex-wrap items-end justify-center gap-[var(--space-2)] ${
        className ?? ""
      }`}
    >
      {srcs.map((src, i) => (
        <div
          key={src}
          className="relative aspect-[9/19.5] w-[clamp(3.5rem,16vw,8rem)] overflow-hidden rounded-[1.2rem]"
        >
          <ImageReveal
            className="absolute inset-0"
            frameClassName="h-full w-full"
            scaleFrom={1.08}
            threshold={0.65}
          >
            <Image
              src={src}
              alt={alts[i]}
              fill
              quality={90}
              sizes="(min-width: 1024px) 16vw, 28vw"
              className="object-cover object-top"
            />
          </ImageReveal>
        </div>
      ))}
    </div>
  );
}