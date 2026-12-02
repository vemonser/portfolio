export type ProjectCover = {
  from: string;
  to: string;
};

export type ProjectMediaBlock =
  | { kind: "browser"; src: string; alt: string; caption?: string }
  | {
      kind: "phones";
      srcs: string[];
      alts: string[];
      /** Optional tablet image, shown larger beside the phones. */
      tabletSrc?: string;
      tabletAlt?: string;
      caption?: string;
    }
  | {
      kind: "video";
      src: string;
      poster: string;
      /** Intrinsic size, when the recording is not the 16:10 capture ratio. */
      width?: number;
      height?: number;
      /** Pin the block and scale it up while the page scrolls. Desktop only. */
      pinned?: boolean;
      caption?: string;
    };

/**
 * One entry in the case-study stream, in reading order.
 *
 * The stream is the only thing the page renders: text and media interleave by
 * position, so a project can read image → text → devices instead of collecting
 * every paragraph before every capture.
 */
export type ProjectBlock =
  | { kind: "text"; heading: string; body: string }
  | {
      kind: "media";
      media: ProjectMediaBlock;
      /** `full` runs to the viewport edges; `contained` uses the content width. */
      layout?: "contained" | "full";
    }
  | {
      kind: "split";
      media: ProjectMediaBlock;
      heading: string;
      body: string;
      /** Which side the prose sits on at desktop widths. */
      side?: "start" | "end";
    };

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  role: string;
  year: string;
  /**
   * Optional one-line descriptor (client type or my contribution). When set it
   * replaces the repeated "role · year" meta on cards and the next-project
   * link; empty falls back to that text.
   */
  descriptor?: string;
  /** Empty when the owner has not published a stack for the project. */
  stack: string[];
  /** Live site, when there is one. */
  url?: string;
  /** Real capture of the live site, served from /public/work. */
  image?: string;
  /** Second capture, revealed on card hover. */
  imageHover?: string;
  /** Case-study stream, in reading order. */
  blocks: ProjectBlock[];
  /** Fallback duotone pair, used only when there is no image. */
  cover: ProjectCover;
  coverAlt: ProjectCover;
  /** Drafts are visible in development, excluded in production. */
  draft?: boolean;
};
