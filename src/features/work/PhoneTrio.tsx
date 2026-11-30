import Image from "next/image";

import ImageReveal from "@/features/ui/ImageReveal";

type Props = {
  /** Mobile screen images. */
  srcs: string[];
  alts: string[];
  /** Optional tablet image, shown larger beside the phones. */
  tabletSrc?: string;
  tabletAlt?: string;
  className?: string;
};

/**
 * A tablet screen beside the mobile screens, no bezel: just the image in a
 * simple rounded clip. The tablet is larger; the phones are clamped so the
 * whole group fits inside the viewport instead of overflowing it.
 */
export default function PhoneTrio({
  srcs,
  alts,
  tabletSrc,
  tabletAlt,
  className,
}: Props) {
  return (
    <div
      className={`phone-trio flex flex-wrap items-end justify-center gap-[var(--space-2)] ${
        className ?? ""
      }`}
    >
      {tabletSrc ? (
        <div className="relative aspect-[3/4] w-[clamp(6rem,26vw,13rem)] overflow-hidden rounded-[1.4rem]">
          <ImageReveal
            className="absolute inset-0"
            frameClassName="h-full w-full"
            scaleFrom={1.08}
            threshold={0.65}
          >
            <Image
              src={tabletSrc}
              alt={tabletAlt ?? "Tablet screen"}
              fill
              quality={90}
              sizes="(min-width: 1024px) 26vw, 40vw"
              className="object-cover object-top"
            />
          </ImageReveal>
        </div>
      ) : null}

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