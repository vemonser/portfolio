import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import type { CalculateMetadataFunction } from "remotion";
import { Img, interpolate, useCurrentFrame } from "remotion";

import {
  buildTimeline,
  offsetAtFrame,
  scaleStops,
} from "./showcase/timeline";
import { STEP_EASE } from "./showcase/components/SteppedScroll";

/*
 * Anom Motion — a clean 16:9 walkthrough of the live project. No text, no
 * intro, no browser chrome: just the site's own sections, top to bottom, with
 * the stepped camera (hold, eased move, hold) the rest of the pipeline uses.
 *
 * Two captures are chained with a crossfade: the long home page scrolls to its
 * bottom, then dissolves into the about page at its top — no jump back up.
 * Every value is a pure function of the frame, so re-renders are byte-stable.
 */

const VIEW_W = 1920;
const VIEW_H = 1080;

const BLACK = "#0b0b0a";

/** Capture geometry, straight from the .sections.json files. */
const HOME = {
  image: "captures/anom-creative/home.desktop.jpg",
  cssWidth: 1440,
  cssHeight: 9907,
  stops: [0, 900, 2518, 4000, 5519, 9007],
};

const ABOUT = {
  image: "captures/anom-creative/about.desktop.jpg",
  cssWidth: 1440,
  cssHeight: 4309,
  stops: [0, 720, 1075, 2036, 2819, 3409],
};

const HOLD = 24;
const MOVE = 18;
const RETURN = 16;

/** Crossfade length between the two pages, in frames. */
const XFADE = 24;

type Walk = ReturnType<typeof buildTimeline>;

/**
 * Builds a stepped timeline. `returnToTop: false` drops the trailing move back
 * to offset 0, so the camera ends parked at the bottom of the page — which is
 * what lets the next page dissolve in without a jump up.
 */
function walk(
  capture: typeof HOME | typeof ABOUT,
  { returnToTop = true }: { returnToTop?: boolean } = {},
): Walk {
  const scale = VIEW_W / capture.cssWidth;
  const timeline = buildTimeline(scaleStops(capture.stops, scale), {
    viewportHeight: VIEW_H,
    imageHeight: capture.cssHeight * scale,
    holdFrames: HOLD,
    moveFrames: MOVE,
    returnFrames: RETURN,
  });

  if (!returnToTop) {
    const last = timeline.segments[timeline.segments.length - 1];
    if (last && last.kind === "move" && last.to === 0) {
      timeline.segments.pop();
      const prev = timeline.segments[timeline.segments.length - 1];
      timeline.totalFrames = prev ? prev.endFrame + 1 : 0;
    }
  }

  return timeline;
}

const HOME_WALK = walk(HOME, { returnToTop: false });
const ABOUT_WALK = walk(ABOUT, { returnToTop: false });

/** About starts XFADE frames before home ends, so the two overlap. */
const ABOUT_FROM = HOME_WALK.totalFrames - XFADE;

export const ANOM_MOTION_DURATION = ABOUT_FROM + ABOUT_WALK.totalFrames;

export const anomMotionMetadata: CalculateMetadataFunction<
  Record<string, unknown>
> = () => ({
  durationInFrames: ANOM_MOTION_DURATION,
});

/** One capture, scrolled by its stepped timeline, with optional crossfade. */
function Walkthrough({
  capture,
  timeline,
  fadeIn = 0,
}: {
  capture: typeof HOME;
  timeline: Walk;
  fadeIn?: number;
}) {
  const frame = useCurrentFrame();
  const scale = VIEW_W / capture.cssWidth;
  const displayHeight = capture.cssHeight * scale;
  const offset = offsetAtFrame(timeline, frame, STEP_EASE);

  const opacity =
    fadeIn > 0
      ? interpolate(frame, [0, fadeIn], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  return (
    <AbsoluteFill
      style={{ background: BLACK, overflow: "hidden", opacity }}
    >
      <Img
        src={staticFile(capture.image)}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: VIEW_W,
          height: displayHeight,
          maxWidth: "none",
          transform: `translateY(${-offset}px)`,
        }}
      />
    </AbsoluteFill>
  );
}

export const AnomMotion = () => {
  useVideoConfig();

  return (
    <AbsoluteFill style={{ background: BLACK }}>
      <Sequence from={0} durationInFrames={HOME_WALK.totalFrames}>
        <Walkthrough capture={HOME} timeline={HOME_WALK} />
      </Sequence>
      <Sequence
        from={ABOUT_FROM}
        durationInFrames={ABOUT_WALK.totalFrames}
      >
        <Walkthrough capture={ABOUT} timeline={ABOUT_WALK} fadeIn={XFADE} />
      </Sequence>
    </AbsoluteFill>
  );
};