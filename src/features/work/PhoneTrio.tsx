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
 * A device shelf: the mobile screens at a size where the page inside them is
 * still legible, no bezel furniture — just the image in a proportional
 * rounded clip. The middle screen sits forward, so three equal captures read
 * as a composition instead of a row of thumbnails.
 *
 * Sizes live in CSS (`.phone-trio__item`), because they have to keep pace with
 * the band and leave the hairline clear on every width.
 */
export default function PhoneTrio({
  srcs,
  alts,
  tabletSrc,
  tabletAlt,
  className,
}: Props) {
  const front = Math.floor(srcs.length / 2);

  return (
    <div className={`phone-trio ${className ?? ""}`}>
      {srcs.map((src, i) => (
        <div
          key={src}
          className={`phone-trio__item phone-trio__item--phone ${
            i === front ? "phone-trio__item--front" : ""
          }`}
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
              sizes="(min-width: 1024px) 26vw, 34vw"
              className="object-cover object-top"
            />
          </ImageReveal>
        </div>
      ))}

      {/*
        The tablet goes last, not first: its capture is the same homepage the
        first phone shows, so putting the two next to each other reads as a
        duplicate. At the end of the shelf they are two screens apart.
      */}
      {tabletSrc ? (
        <div className="phone-trio__item phone-trio__item--tablet">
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
              sizes="(min-width: 1024px) 30vw, 40vw"
              className="object-cover object-top"
            />
          </ImageReveal>
        </div>
      ) : null}
    </div>
  );
}
