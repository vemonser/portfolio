import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import type { CalculateMetadataFunction } from "remotion";

import {
  buildTimeline,
  offsetAtFrame,
  scaleStops,
} from "./showcase/timeline";
import { STEP_EASE } from "./showcase/components/SteppedScroll";
import { Img } from "remotion";
import { useCurrentFrame } from "remotion";

/*
 * Anom Motion — a clean 16:9 walkthrough of the live project. No text, no
 * intro, no browser chrome: just the site's own sections, top to bottom, with
 * the stepped camera (hold, eased move, hold) the rest of the pipeline uses.
 *
 * Two captures are chained: the long home page, then the about page. Every
 * value is a pure function of the frame, so re-renders are byte-stable.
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

type Walk = ReturnType<typeof buildTimeline>;

function walk(capture: typeof HOME | typeof ABOUT): Walk {
  const scale = VIEW_W / capture.cssWidth;
  return buildTimeline(scaleStops(capture.stops, scale), {
    viewportHeight: VIEW_H,
    imageHeight: capture.cssHeight * scale,
    holdFrames: HOLD,
    moveFrames: MOVE,
    returnFrames: RETURN,
  });
}

const HOME_WALK = walk(HOME);
const ABOUT_WALK = walk(ABOUT);

export const ANOM_MOTION_DURATION = HOME_WALK.totalFrames + ABOUT_WALK.totalFrames;

export const anomMotionMetadata: CalculateMetadataFunction<
  Record<string, unknown>
> = () => ({
  durationInFrames: ANOM_MOTION_DURATION,
});

/** One capture, scrolled by its stepped timeline. */
function Walkthrough({ capture, timeline }: { capture: typeof HOME; timeline: Walk }) {
  const frame = useCurrentFrame();
  const scale = VIEW_W / capture.cssWidth;
  const displayHeight = capture.cssHeight * scale;
  const offset = offsetAtFrame(timeline, frame, STEP_EASE);

  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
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
      <Sequence from={HOME_WALK.totalFrames} durationInFrames={ABOUT_WALK.totalFrames}>
        <Walkthrough capture={ABOUT} timeline={ABOUT_WALK} />
      </Sequence>
    </AbsoluteFill>
  );
};