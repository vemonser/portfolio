import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { useEffect, useState } from "react";

/*
 * Anom Motion — a full motion-graphics case-study film, cut entirely in
 * Remotion. Not a scroll recording: six directed scenes with kinetic type,
 * camera push-ins, 3D tilts and depth, hard cuts with a motion-blur seam.
 *
 * Everything is deterministic (no clocks, no random): every value is a pure
 * function of the frame, so a re-render is byte-stable and CI can diff frames.
 *
 * Scenes (30 fps, 660 frames = 22 s):
 *   01  Logo reveal        0   – 90
 *   02  Hero push-in       90  – 210
 *   03  Kinetic statement  210 – 330
 *   04  Detail + depth     330 – 450
 *   05  Devices            450 – 570
 *   06  Outro              570 – 660
 */

const BLACK = "#0b0b0a";
const BONE = "#f5f1e8";
const LIME = "#c6f035";
const ACCENT = "#b4472a";
const WARM = "#8a7f72";
const HAIRLINE = "rgba(245, 241, 232, 0.16)";

const EASE = Easing.bezier(0.7, 0, 0.2, 1);
const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

const mono: React.CSSProperties = {
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: 18,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: WARM,
  margin: 0,
};

const sans: React.CSSProperties = {
  fontFamily: '"Inter", sans-serif',
  fontWeight: 600,
  letterSpacing: "-0.045em",
  lineHeight: 0.9,
  color: BONE,
  margin: 0,
};

const PROJECT = {
  name: "Anom Creative",
  url: "anomcreative.com",
  tagline: "Brand systems that think, move and evolve.",
  close: "Let’s make it move.",
  year: "2026",
} as const;

/* ---- shared helpers ---- */

function useFonts() {
  const [handle] = useState(() => delayRender("Loading the site fonts"));

  useEffect(() => {
    Promise.all([
      document.fonts.load('600 260px "Inter"'),
      document.fonts.load('400 44px "Inter"'),
      document.fonts.load('400 18px "JetBrains Mono"'),
    ])
      .then(() => document.fonts.ready)
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
}

const FontFaces = () => (
  <style>{`
    @font-face {
      font-family: "Inter";
      src: url(${staticFile("fonts/inter.woff2")}) format("woff2");
      font-weight: 100 900;
      font-style: normal;
      font-display: block;
    }
    @font-face {
      font-family: "JetBrains Mono";
      src: url(${staticFile("fonts/jetbrains.woff2")}) format("woff2");
      font-weight: 400;
      font-style: normal;
      font-display: block;
    }
  `}</style>
);

const Vignette = () => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background:
        "radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)",
    }}
  />
);

/** Faint animated film grain, deterministic per frame. */
function Grain() {
  const frame = useCurrentFrame();
  const step = Math.floor(frame / 2);
  const bg = 8 + (step % 5);
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: 0.05,
        mixBlendMode: "overlay",
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")",
        backgroundPosition: `${(step * 37) % 120}px ${(step * 53) % 120}px`,
        filter: `contrast(${120 + bg}%)`,
      }}
    />
  );
}

/** A thin lime rule that draws left→right. */
function Rule({
  progress,
  width,
  color = LIME,
  height = 5,
  glow = false,
}: {
  progress: number;
  width: number | string;
  color?: string;
  height?: number;
  glow?: boolean;
}) {
  return (
    <div
      style={{
        height,
        width: `calc(${typeof width === "number" ? `${width}px` : width} * ${progress})`,
        maxWidth: "100%",
        background: color,
        boxShadow: glow ? `0 0 24px ${color}66` : undefined,
        transformOrigin: "left center",
      }}
    />
  );
}

/** Per-character kinetic reveal. `progress` 0→1 staggers chars left to right. */
function KineticText({
  text,
  progress,
  style,
  charStagger = 0.06,
}: {
  text: string;
  progress: number;
  style?: React.CSSProperties;
  charStagger?: number;
}) {
  const chars = text.split("");
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", ...style }}>
      {chars.map((char, i) => {
        const start = i * charStagger;
        const local = interpolate(progress, [start, start + 0.4], [0, 1], {
          easing: EASE_OUT,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              whiteSpace: "pre",
              opacity: local,
              transform: `translateY(${(1 - local) * 0.5}em) rotate(${(1 - local) * 6}deg)`,
            }}
          >
            {char === " " ? "\u00A0" : char}
          </span>
        );
      })}
    </span>
  );
}

/** A corner HUD: chapter index + url, top and bottom. */
function Hud({ index, label }: { index: string; label: string }) {
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 34,
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <p style={{ ...mono, color: BONE }}>
          {index} / {label}
        </p>
        <p style={{ ...mono, color: BONE }}>{PROJECT.url}</p>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 30,
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <p style={{ ...mono }}>{PROJECT.name} — case study</p>
        <p style={{ ...mono }}>{PROJECT.year}</p>
      </div>
    </>
  );
}

/* ---- 01 · Logo reveal (0–90) ---- */

function LogoReveal() {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [0, 20], [0, 1], {
    easing: EASE,
    extrapolateRight: "clamp",
  });
  const mark = interpolate(frame, [6, 34], [0, 1], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const lift = interpolate(frame, [6, 34], [40, 0], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const rule = interpolate(frame, [16, 40], [0, 1], {
    easing: EASE,
    extrapolateRight: "clamp",
  });
  const tag = interpolate(frame, [30, 52], [0, 1], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const exit = interpolate(frame, [78, 90], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: BLACK, opacity: exit }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(70% 70% at 20% 80%, ${ACCENT}22, transparent 70%)`,
          opacity: enter,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "72px 96px 64px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity: enter,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <p style={mono}>Anom Creative / Design &amp; Development</p>
          <p style={mono}>{PROJECT.year}</p>
        </div>

        <div style={{ transform: `translateY(${lift}px)`, opacity: mark }}>
          <h1
            style={{
              margin: 0,
              fontFamily: '"Inter", sans-serif',
              fontSize: 300,
              lineHeight: 0.82,
              letterSpacing: "-0.055em",
              fontWeight: 600,
              color: BONE,
            }}
          >
            anom
            <span
              style={{
                fontSize: "0.2em",
                verticalAlign: "super",
                letterSpacing: 0,
                marginLeft: "0.06em",
              }}
            >
              ®
            </span>
          </h1>

          <div
            style={{
              height: 1,
              background: HAIRLINE,
              margin: "44px 0 28px",
              transform: `scaleX(${rule})`,
              transformOrigin: "left center",
            }}
          />

          <p
            style={{
              margin: 0,
              maxWidth: 900,
              fontFamily: '"Inter", sans-serif',
              fontSize: 44,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
              color: "rgba(245, 241, 232, 0.78)",
              opacity: tag,
              transform: `translateY(${(1 - tag) * 24}px)`,
            }}
          >
            {PROJECT.tagline}
          </p>
        </div>

        <div>
          <Rule progress={rule} width="100%" />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 22,
            }}
          >
            <p style={{ ...mono, color: "rgba(245,241,232,0.55)" }}>
              Cairo / Worldwide
            </p>
            <p style={{ ...mono, color: "rgba(245,241,232,0.55)" }}>
              Case study — 01
            </p>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* ---- 02 · Hero push-in (90–210) ---- */

const HERO_FRAMES = 120;

function HeroPush() {
  const frame = useCurrentFrame();

  const scale = interpolate(frame, [0, HERO_FRAMES], [1.08, 1.0], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const y = interpolate(frame, [0, HERO_FRAMES], [-20, 20], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const enter = interpolate(frame, [0, 14], [0, 1], {
    extrapolateRight: "clamp",
  });
  const hud = interpolate(frame, [10, 26], [0, 1], {
    easing: EASE,
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: BLACK, opacity: enter }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          transform: `scale(${scale}) translateY(${y}px)`,
        }}
      >
        <Img
          src={staticFile("projects/anom/cover.webp")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      </div>

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(11,11,10,0.55) 0%, transparent 20%, transparent 78%, rgba(11,11,10,0.6) 100%)",
        }}
      />

      <div style={{ opacity: hud }}>
        <Hud index="02" label="Hero" />
      </div>
    </AbsoluteFill>
  );
}

/* ---- 03 · Kinetic statement (210–330) ---- */

const STATEMENT = ["THINK", "MOVE", "EVOLVE"];

function Statement() {
  const frame = useCurrentFrame();

  const bg = interpolate(frame, [0, 24], [1.12, 1.0], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const enter = interpolate(frame, [0, 12], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: BLACK, opacity: enter }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${bg})`,
        }}
      >
        <Img
          src={staticFile("projects/anom/section-a.webp")}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(11,11,10,0.62) 0%, rgba(11,11,10,0.35) 45%, rgba(11,11,10,0.7) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 120px",
          gap: 8,
        }}
      >
        {STATEMENT.map((word, i) => {
          const start = 12 + i * 16;
          const p = interpolate(frame, [start, start + 30], [0, 1], {
            easing: EASE_OUT,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const out = interpolate(frame, [108, 120], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div key={word} style={{ opacity: p * out, overflow: "hidden" }}>
              <KineticText
                text={word}
                progress={p}
                style={{
                  ...sans,
                  fontSize: 220,
                  lineHeight: 0.86,
                  color: i === 1 ? LIME : BONE,
                }}
              />
            </div>
          );
        })}
      </div>

      <div style={{ opacity: enter }}>
        <Hud index="03" label="Ethos" />
      </div>
    </AbsoluteFill>
  );
}

/* ---- 04 · Detail + depth (330–450) ---- */

const DETAIL_FRAMES = 120;

function DetailDepth() {
  const frame = useCurrentFrame();

  // Two panels slide in opposite directions with a subtle 3D tilt.
  const slideA = interpolate(frame, [0, DETAIL_FRAMES], [60, -60], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const slideB = interpolate(frame, [0, DETAIL_FRAMES], [-40, 40], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const rot = interpolate(frame, [0, DETAIL_FRAMES], [-4, 2], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const enter = interpolate(frame, [0, 16], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: BLACK, opacity: enter }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(80% 80% at 80% 20%, ${ACCENT}1f, transparent 70%)`,
        }}
      />

      <div
        style={{
          position: "absolute",
          left: 120,
          top: 150,
          width: 980,
          height: 620,
          overflow: "hidden",
          transform: `translateX(${slideA}px) perspective(1400px) rotateY(${rot}deg)`,
          outline: `1px solid ${HAIRLINE}`,
          outlineOffset: -1,
          boxShadow: "0 40px 120px rgba(0,0,0,0.5)",
        }}
      >
        <Img
          src={staticFile("projects/anom/detail.webp")}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          right: 110,
          bottom: 130,
          width: 720,
          height: 460,
          overflow: "hidden",
          transform: `translateX(${slideB}px) perspective(1400px) rotateY(${-rot}deg)`,
          outline: `1px solid ${HAIRLINE}`,
          outlineOffset: -1,
          boxShadow: "0 30px 90px rgba(0,0,0,0.55)",
        }}
      >
        <Img
          src={staticFile("projects/anom/section-b.webp")}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>

      <div style={{ opacity: enter }}>
        <Hud index="04" label="Detail" />
      </div>
    </AbsoluteFill>
  );
}

/* ---- 05 · Devices (450–570) ---- */

const DEVICE_FRAMES = 120;

function Devices() {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [0, 16], [0, 1], {
    extrapolateRight: "clamp",
  });
  const float = interpolate(frame, [0, DEVICE_FRAMES], [16, -16], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const rot = interpolate(frame, [0, DEVICE_FRAMES], [6, -4], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const glow = interpolate(frame, [20, 70], [0, 1], {
    easing: EASE,
    extrapolateRight: "clamp",
  });
  const exit = interpolate(frame, [108, 120], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: BLACK, opacity: enter * exit }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(60% 60% at 50% 60%, ${LIME}14, transparent 70%)`,
          opacity: glow,
        }}
      />

      {/* Desktop capture, tilted back */}
      <div
        style={{
          position: "absolute",
          left: 150,
          top: 190,
          width: 1180,
          height: 720,
          overflow: "hidden",
          transform: `perspective(1600px) rotateY(${rot}deg) rotateX(2deg) translateY(${float}px)`,
          outline: `1px solid ${HAIRLINE}`,
          outlineOffset: -1,
          boxShadow: "0 50px 140px rgba(0,0,0,0.6)",
        }}
      >
        <Img
          src={staticFile("captures/anom-creative/home.desktop.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }}
        />
      </div>

      {/* Phone, floating in front */}
      <div
        style={{
          position: "absolute",
          right: 190,
          bottom: 120,
          width: 300,
          height: 620,
          borderRadius: 44,
          overflow: "hidden",
          transform: `perspective(1400px) rotateY(${-rot * 1.6}deg) translateY(${-float}px)`,
          outline: `6px solid #1a1a18`,
          outlineOffset: -6,
          boxShadow: "0 40px 110px rgba(0,0,0,0.7)",
        }}
      >
        <Img
          src={staticFile("projects/anom/mobile.webp")}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }}
        />
      </div>

      <div style={{ opacity: enter }}>
        <Hud index="05" label="Devices" />
      </div>
    </AbsoluteFill>
  );
}

/* ---- 06 · Outro (570–660) ---- */

function Outro() {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [0, 16], [0, 1], {
    easing: EASE,
    extrapolateRight: "clamp",
  });
  const lift = interpolate(frame, [0, 18], [26, 0], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });
  const rule = interpolate(frame, [8, 30], [0, 1], {
    easing: EASE,
    extrapolateRight: "clamp",
  });
  const cta = interpolate(frame, [22, 44], [0, 1], {
    easing: EASE_OUT,
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: BLACK }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(60% 60% at 82% 78%, ${LIME}18, transparent 70%)`,
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "72px 96px 64px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity: enter,
          transform: `translateY(${lift}px)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <p style={mono}>{PROJECT.name}</p>
          <p style={mono}>{PROJECT.year}</p>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 64 }}>
          <h2
            style={{
              margin: 0,
              fontFamily: '"Inter", sans-serif',
              fontWeight: 600,
              fontSize: 156,
              lineHeight: 0.9,
              letterSpacing: "-0.05em",
              color: BONE,
            }}
          >
            Let&rsquo;s make it
            <br />
            move.
          </h2>

          <div
            style={{
              width: 132,
              height: 132,
              borderRadius: 999,
              background: LIME,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: '"Inter", sans-serif',
              fontSize: 54,
              color: BLACK,
              marginBottom: 12,
              opacity: cta,
              transform: `scale(${0.6 + cta * 0.4})`,
            }}
          >
            →
          </div>
        </div>

        <div>
          <div
            style={{
              height: 1,
              background: HAIRLINE,
              marginBottom: 24,
              transform: `scaleX(${rule})`,
              transformOrigin: "left center",
            }}
          />
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <p style={{ ...mono, color: BONE }}>{PROJECT.url}</p>
            <p style={{ ...mono, color: "rgba(245,241,232,0.55)" }}>
              Brand systems / Film / Digital
            </p>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* ---- motion-blur seam between hard cuts ---- */

function CutBlur({ at }: { at: number }) {
  const frame = useCurrentFrame();
  const d = frame - at;
  const strength = interpolate(d, [-4, 0, 4], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (strength <= 0.01) return null;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        backdropFilter: `blur(${strength * 6}px)`,
        background: `rgba(11,11,10,${strength * 0.35})`,
      }}
    />
  );
}

export const AnomMotion = () => {
  useFonts();

  return (
    <AbsoluteFill
      style={{
        background: BLACK,
        color: BONE,
        fontFamily: '"Inter", sans-serif',
        WebkitFontSmoothing: "antialiased",
      }}
    >
      <FontFaces />

      <Sequence from={0} durationInFrames={90}>
        <LogoReveal />
      </Sequence>
      <Sequence from={90} durationInFrames={120}>
        <HeroPush />
      </Sequence>
      <Sequence from={210} durationInFrames={120}>
        <Statement />
      </Sequence>
      <Sequence from={330} durationInFrames={120}>
        <DetailDepth />
      </Sequence>
      <Sequence from={450} durationInFrames={120}>
        <Devices />
      </Sequence>
      <Sequence from={570} durationInFrames={90}>
        <Outro />
      </Sequence>

      <CutBlur at={90} />
      <CutBlur at={210} />
      <CutBlur at={330} />
      <CutBlur at={450} />
      <CutBlur at={570} />

      <Grain />
      <Vignette />
    </AbsoluteFill>
  );
};

export const ANOM_MOTION_DURATION = 660;