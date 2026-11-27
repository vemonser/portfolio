import Image from "next/image";

import { copy } from "@/content/copy";

/**
 * The About portrait. A real photograph now exists, so the facts column keeps
 * its second edge — a face above the "at a glance" list — without pretending to
 * be a full-bleed image. Square source, shown square so nothing is cropped.
 */
export default function PortraitFigure() {
  return (
    <figure className="m-0 mb-[var(--space-4)]">
      <Image
        src="/profile/1795531056121.jpg"
        alt={copy.about.portraitAlt}
        width={1024}
        height={1024}
        sizes="(min-width: 1024px) 33vw, 100vw"
        className="block aspect-square w-full border border-[var(--line-hairline)] object-cover"
      />
    </figure>
  );
}