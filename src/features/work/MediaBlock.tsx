import Image from "next/image";

import type { ProjectMediaBlock } from "@/content/projects/types";
import ImageReveal from "@/features/ui/ImageReveal";
import TextReveal from "@/features/ui/TextReveal";
import Parallax from "@/features/ui/Parallax";

import BrowserFrame from "./BrowserFrame";
import PhoneTrio from "./PhoneTrio";
import PinnedVideo from "./PinnedVideo";
import ProjectVideo from "./ProjectVideo";
import { COVER_ASPECT } from "./cover";

type Props = {
  block: ProjectMediaBlock;
  title: string;
  /** Live site, when there is one; its hostname labels the browser chrome. */
  url?: string;
  priority?: boolean;
  /**
   * `full` runs to the viewport edges, `contained` uses the content width.
   * Device line-ups ignore both: they are always a full-width band.
   */
  layout?: "contained" | "full";
  className?: string;
};

function hostname(url?: string): string {
  if (!url) return "";
  return new URL(url).hostname.replace(/^www\./, "");
}

function Caption({ children }: { children?: string }) {
  if (!children) return null;

  return (
    <figcaption className="mt-[var(--space-1)] max-w-[60ch] text-small leading-[1.6] text-warm">
      <TextReveal as="span" className="block">
        {children}
      </TextReveal>
    </figcaption>
  );
}

/**
 * One block of the case-study stream.
 *
 * Three shapes, and only three: a browser capture (the page's own width or
 * full-bleed), a pinned film that grows as you scroll, and a device line-up
 * that sits on a full-width band instead of inside a 16:10 box. The frame is
 * shared so a mockup can never crop differently from its neighbour.
 */
export default function MediaBlock({
  block,
  title,
  url,
  priority = false,
  layout = "contained",
  className,
}: Props) {
  if (block.kind === "phones") {
    return (
      <figure className={`case-phones ${className ?? ""}`}>
        <div className="case-phones__band">
          <PhoneTrio
            srcs={block.srcs}
            alts={block.alts}
            tabletSrc={block.tabletSrc}
            tabletAlt={block.tabletAlt}
          />
        </div>
        <Caption>{block.caption}</Caption>
      </figure>
    );
  }

  if (block.kind === "video" && block.pinned) {
    return (
      <PinnedVideo
        src={block.src}
        poster={block.poster}
        label={`${title} — scroll-through recording`}
        width={block.width ?? 1920}
        height={block.height ?? 1080}
        caption={block.caption}
        className={className}
      />
    );
  }

  const width = layout === "full" ? "case-media--bleed" : "case-media--contained";

  return (
    <figure className={`${width} ${className ?? ""}`}>
      <ImageReveal
        frameClassName={`relative block ${block.kind === "video" ? "aspect-video" : COVER_ASPECT}`}
        className="relative block"
        threshold={0.5}
        duration={1200}
      >
        <BrowserFrame address={hostname(url)}>
          <span
            className={`relative block overflow-hidden ${
              block.kind === "video" ? "aspect-video" : COVER_ASPECT
            }`}
          >
            {block.kind === "video" ? (
              <ProjectVideo
                src={block.src}
                poster={block.poster}
                label={`${title} — scroll-through recording`}
                className="absolute inset-0 block h-full w-full object-cover"
              />
            ) : (
              <Parallax className="absolute inset-0">
                <Image
                  src={block.src}
                  alt={block.alt}
                  fill
                  loading={priority ? "eager" : "lazy"}
                  quality={90}
                  sizes="100vw"
                  className="object-cover object-top"
                />
              </Parallax>
            )}
          </span>
        </BrowserFrame>
      </ImageReveal>
      <Caption>{block.caption}</Caption>
    </figure>
  );
}
