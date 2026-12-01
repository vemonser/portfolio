/**
 * Per-project capture overrides. The URL comes from the project data; only
 * behaviour that is specific to a site lives here.
 *
 * A hand-made image at `public/thumbnails/overrides/<slug>.*` always wins and
 * the script skips capturing that project.
 *
 * waitForSelector: an element that only exists once the intro has finished.
 * waitForGone: an overlay/preloader that must be detached or fully transparent
 *   before the shot. This is the primary "intro is over" signal; the fixed
 *   delay below is only a short settle on top of it.
 * extraDelay: ms after the conditions above, before the viewport shot.
 * scrollY: fixed scroll position (default 0).
 * click: selector to dismiss an intro/overlay before the shot.
 * css: extra page CSS (cursor followers, chat widgets, ...).
 * crop: normalised crop of the screenshot before the 16:10 resize.
 * cropToSelector: crop to this element's box instead of a normalised crop.
 * video: pause the hero video at a chosen currentTime and shoot that frame.
 * previewOffset: scroll offset for the card's hover frame. The frame is
 *   written to the project's `imageHover` path, so a clean full-section crop
 *   replaces the old arbitrary 45%/90% capture. `null` keeps the simple scale
 *   hover (the hover frame is a copy of the hero, so the crossfade is a no-op).
 */
export type VideoCapture = {
  /** CSS selector; defaults to the largest visible <video>. */
  selector?: string;
  /** Seconds to seek to before the shot. */
  time: number;
};

export type ThumbnailCrop = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type ThumbnailOverride = {
  waitForSelector?: string;
  waitForGone?: string;
  extraDelay?: number;
  scrollY?: number;
  click?: string;
  css?: string;
  crop?: ThumbnailCrop;
  cropToSelector?: string;
  video?: VideoCapture;
  previewOffset?: number | null;
};

export const thumbnailOverrides: Record<string, ThumbnailOverride> = {
  "anom-creative": {
    // The intro locks the document with `html.anom-intro-lock` and drops the
    // curtain. Wait for the class to go, then shoot the settled hero.
    waitForSelector: "html:not(.anom-intro-lock)",
    waitForGone: ".page-curtain",
    // "Selected work" + the full ABSER card. The next card starts at the
    // bottom edge, so no text is cut mid-sentence.
    previewOffset: 2518,
  },
  fambam: {
    // `#preloader` is a full-screen fixed layer; the body flips to `.loaded`
    // when it detaches. Waiting for the layer is the real signal.
    waitForGone: "#preloader",
    // Let the marquee start from a settled phase before freezing the frame.
    extraDelay: 900,
    // The final statement + footer, reached at the bottom of the page. The
    // whole sentence is visible; the client logos above are a clean edge.
    previewOffset: 3863,
  },
  advrt: {
    // Hero video: 19.7s aerial loop. 7s is a sharp, well-composed frame.
    video: { time: 7 },
    extraDelay: 500,
    // Bottom of the video + the full white stats card. The video is an
    // abstract texture at this edge, so nothing readable is clipped.
    previewOffset: 1614,
  },
  "al-ghaith": {
    // Hero video: 58.9s city loop. The camera is still near the start, so an
    // early frame is the sharpest the loop offers (later frames drift soft).
    video: { time: 1 },
    // The site frames the video inside a light page margin; crop to the video
    // itself so the card is edge-to-edge like the other three.
    cropToSelector: "#home video",
    // The services panel is 865px tall and fits the 900px viewport; only a
    // thin strip of the next section shows at the bottom.
    previewOffset: 3472,
  },
};

/** Short settle after the real intro conditions, not a substitute for them. */
export const DEFAULT_EXTRA_DELAY = 600;
