import Image from "next/image";

import ImageReveal from "@/features/ui/ImageReveal";

import { copy } from "@/content/copy";

/**
 * The About portrait. A real photograph now exists, so the facts column keeps
 * its second edge — a face above the "at a glance" list — without pretending to
 * be a full-bleed image. Square source, shown square so nothing is cropped.
 *
 * The image is drawn by the shared reveal clock through ImageReveal, so the
 * portrait arrives with the same line-reveal gesture as every other image on
 * the site instead of flashing in fully formed.
 */
export default function PortraitFigure() {
  return (
    <figure className="m-0 mb-[var(--space-4)]">
      <ImageReveal
        threshold={0.65}
        frameClassName="aspect-square w-full border border-[var(--line-hairline)]"
      >
        <Image
          src="/profile/1795531056121.jpg"
          alt={copy.about.portraitAlt}
          fill
          sizes="(min-width: 1024px) 33vw, 100vw"
          className="object-cover"
        />
      </ImageReveal>
    </figure>
  );
}
