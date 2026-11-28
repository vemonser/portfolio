import * as THREE from "three";

import { FULLSCREEN_VERT } from "../glsl/composite";
import { FluidField } from "../heroC/fluid";
import { PRISMATIC_FRAG } from "./shader";

/*
 * Prismatic Slats scene.
 *
 * The fluted-glass composite (shader.ts) over the shared GPU Navier–Stokes
 * solver (heroC/fluid.ts). The pointer pours two-colour liquid; when it has
 * been away the surface wanders on its own so it is never empty. Reduced
 * motion draws one settled frame and stops; off-screen and hidden tabs pause.
 *
 * The scene never owns layout: the canvas fills its section (the hero's
 * `.hero-scene` box) and is read once per resize.
 */

const PIXEL_RATIO_DESKTOP = 2;
const PIXEL_RATIO_TOUCH = 2;
const SIM_DESKTOP = 512;
const SIM_TOUCH = 256;
const PRESSURE_DESKTOP = 16;
const PRESSURE_TOUCH = 10;

const IDLE_EVERY = 1.2;
const POINTER_FORCE = 0.55;

// Brand liquid: lime and bone on ink. Stored as dye channels R / G.
const COLOR_A = new THREE.Color(0xc6f035); // lime — down-and-to-the-left
const COLOR_B = new THREE.Color(0xf5f1e8); // bone — up-and-to-the-right
const BACKGROUND = new THREE.Color(0x171614); // ink

const DYE_A = new THREE.Vector3(1, 0, 0);
const DYE_B = new THREE.Vector3(0, 1, 0);

export type PrismaticMetrics = {
  fps: number;
  simWidth: number;
  simHeight: number;
  dpr: number;
  passes: number;
};

export type PrismaticScene = {
  start: () => void;
  stop: () => void;
  dispose: () => void;
  setPointer: (x: number, y: number) => void;
  getMetrics: () => PrismaticMetrics;
};

export type PrismaticSceneOptions = {
  canvas: HTMLCanvasElement;
  section: HTMLElement;
  /** 0..1 still frame for reduced motion / poster; null animates live. */
  poster?: number | null;
  onFirstFrame?: () => void;
  onContextLost?: () => void;
  onMetrics?: (metrics: PrismaticMetrics) => void;
};

const isCoarsePointer = () => window.matchMedia("(pointer: coarse)").matches;

const renderPixelRatio = () =>
  Math.min(
    window.devicePixelRatio || 1,
    isCoarsePointer() ? PIXEL_RATIO_TOUCH : PIXEL_RATIO_DESKTOP,
  );

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function createPrismaticScene({
  canvas,
  section,
  poster = null,
  onFirstFrame,
  onContextLost,
  onMetrics,
}: PrismaticSceneOptions): PrismaticScene {
  const frozen = poster !== null;
  const startedAt = performance.now();
  canvas.dataset.running = "0";

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(BACKGROUND.getHex(), 1);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);

  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uDensity: { value: null as THREE.Texture | null },
    uColorA: { value: COLOR_A },
    uColorB: { value: COLOR_B },
    uBackground: { value: BACKGROUND },
    uFlutes: { value: 8 },
    uAngle: { value: 28 },
    uRefraction: { value: 4 },
    uAberration: { value: 0.61 },
    uSoftness: { value: 0.5 },
    uWave: { value: 0.012 },
    uWaveFrequency: { value: 1.5 },
    uDrift: { value: 0 },
    uHighlight: { value: 0.16 },
    uHighlightSoftness: { value: 0.3 },
    uLightAngle: { value: -90 },
    uTexture: { value: 0.7 },
    uGrain: { value: 0.05 },
    uSpeed: { value: 1 },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: PRISMATIC_FRAG,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(quad, material));

  // --- simulation ---------------------------------------------------------

  let fluid: FluidField | null = null;

  /**
   * A deterministic, low-contrast wash at the edges so the fluted glass and
   * the two brand colours read at rest. The centre is left almost empty: the
   * headline sits there and needs a calm, dark ground for AA contrast.
   */
  const seedField = () => {
    if (!fluid) return;

    const seeds: Array<
      [number, number, number, number, THREE.Vector3]
    > = [
      [0.1, 0.22, 0.42, 0.055, DYE_A],
      [0.88, 0.18, 0.34, 0.05, DYE_B],
      [0.08, 0.78, 0.38, 0.06, DYE_A],
      [0.92, 0.72, 0.32, 0.055, DYE_B],
      [0.5, 0.06, 0.24, 0.045, DYE_A],
      [0.5, 0.94, 0.22, 0.045, DYE_B],
    ];

    for (const [x, y, amount, radius, color] of seeds) {
      fluid.splat(x, y, 0, 0, amount, radius, color);
    }
  };

  const simSize = () => {
    const aspect = Math.max(
      0.35,
      canvas.clientWidth / Math.max(1, canvas.clientHeight),
    );
    const max = isCoarsePointer() ? SIM_TOUCH : SIM_DESKTOP;
    if (aspect >= 1) {
      return { width: max, height: Math.max(96, Math.round(max / aspect)) };
    }
    return {
      width: Math.max(72, Math.round(max * aspect)),
      height: max,
    };
  };

  const buildFluid = () => {
    fluid?.dispose();
    const { width, height } = simSize();
    fluid = new FluidField(renderer, width, height, {
      iterations: isCoarsePointer() ? PRESSURE_TOUCH : PRESSURE_DESKTOP,
      aspect: width / height,
    });
    uniforms.uDensity.value = fluid.densityTexture;
    seedField();
  };

  // --- state --------------------------------------------------------------

  const pointer = { x: 0.5, y: 0.5 };
  const previous = { x: 0.5, y: 0.5 };
  let pointerMoved = false;
  let idleClock = 0;
  let seed = 0x9e3779b9;

  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  const dyeScratch = new THREE.Vector3();

  /** Colour a stroke by its direction: up-right → B, down-left → A. */
  const dyeForStroke = (dx: number, dy: number) => {
    const dir = dx + dy; // up-and-to-the-right is positive
    const t = clamp01(0.5 + dir * 6.0);
    dyeScratch.set(
      DYE_A.x * (1 - t) + DYE_B.x * t,
      DYE_A.y * (1 - t) + DYE_B.y * t,
      0,
    );
    return dyeScratch;
  };

  let running = false;
  let disposed = false;
  let frameId = 0;
  let lastTime = 0;
  let firstFrameSent = false;
  let frames = 0;
  let fpsWindow = 0;
  let lastFps = 0;

  // --- input --------------------------------------------------------------

  const splatPointer = () => {
    pointerMoved = false;
    if (!fluid) return;

    const dx = pointer.x - previous.x;
    const dy = pointer.y - previous.y;
    const distance = Math.hypot(dx, dy);

    // A jump is a re-entry, not a stroke.
    if (distance > 0.22) {
      previous.x = pointer.x;
      previous.y = pointer.y;
      return;
    }
    if (distance < 0.0004) return;

    const amount = Math.min(1.0, 0.16 + distance * 4);
    fluid.splat(
      pointer.x,
      pointer.y,
      dx * POINTER_FORCE,
      dy * POINTER_FORCE,
      amount,
      0.00085,
      dyeForStroke(dx, dy),
    );
    previous.x = pointer.x;
    previous.y = pointer.y;
  };

  const runIdle = (dt: number) => {
    if (!fluid) return;
    idleClock += dt;
    if (idleClock < IDLE_EVERY) return;
    idleClock = 0;

    // Replenish the edges, never the middle: the headline needs a calm
    // ground, and the flutes already read across the full hero.
    const vertical = random() < 0.5;
    const x = vertical
      ? random() < 0.5
        ? 0.08 + random() * 0.16
        : 0.76 + random() * 0.16
      : 0.14 + random() * 0.72;
    const y = vertical
      ? 0.14 + random() * 0.72
      : random() < 0.5
        ? 0.07 + random() * 0.15
        : 0.78 + random() * 0.15;
    const dx = (random() - 0.5) * 0.003;
    const dy = (random() - 0.5) * 0.003;
    fluid.splat(x, y, dx, dy, 0.085, 0.018, dyeForStroke(dx, dy));
  };

  // --- draw ---------------------------------------------------------------

  const getMetrics = (): PrismaticMetrics => ({
    fps: Math.round(lastFps),
    simWidth: fluid?.metrics.width ?? 0,
    simHeight: fluid?.metrics.height ?? 0,
    dpr: Number(renderPixelRatio().toFixed(2)),
    passes: fluid?.metrics.passes ?? 0,
  });

  const draw = (seconds: number) => {
    if (disposed) return;

    const dt = lastTime > 0 ? Math.min(seconds - lastTime, 1 / 20) : 1 / 60;
    lastTime = seconds;

    if (fluid && !frozen && running) {
      fluid.metrics.passes = 0;
      if (pointerMoved) splatPointer();
      runIdle(dt);
      fluid.step(dt);
    }

    uniforms.uTime.value = seconds;
    if (fluid) uniforms.uDensity.value = fluid.densityTexture;

    renderer.setRenderTarget(null);
    renderer.render(scene, camera);

    if (!firstFrameSent) {
      firstFrameSent = true;
      onFirstFrame?.();
    }

    if (running) {
      frames += 1;
      if (fpsWindow === 0) fpsWindow = seconds;
      if (seconds - fpsWindow >= 0.5) {
        lastFps = frames / (seconds - fpsWindow);
        frames = 0;
        fpsWindow = seconds;
        const metrics = getMetrics();
        section.dataset.fps = lastFps.toFixed(0);
        onMetrics?.(metrics);
      }
    }
  };

  const loop = () => {
    if (!running) return;
    draw(performance.now() / 1000 - startedAt);
    frameId = requestAnimationFrame(loop);
  };

  const start = () => {
    if (running || disposed || frozen) return;
    running = true;
    canvas.dataset.running = "1";
    lastTime = 0;
    frameId = requestAnimationFrame(loop);
  };

  const stop = () => {
    running = false;
    canvas.dataset.running = "0";
    cancelAnimationFrame(frameId);
    frameId = 0;
  };

  // --- lifecycle ----------------------------------------------------------

  const resize = () => {
    if (disposed) return;

    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const aspect = width / height;

    renderer.setPixelRatio(renderPixelRatio());
    renderer.setSize(width, height, false);
    uniforms.uAspect.value = aspect;

    const currentAspect = fluid ? fluid.metrics.width / fluid.metrics.height : 0;
    if (!fluid || Math.abs(currentAspect - aspect) / aspect > 0.08) {
      buildFluid();
    }

    draw(frozen ? (poster ?? 0) : performance.now() / 1000 - startedAt);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const onLost = (event: Event) => {
    event.preventDefault();
    stop();
    onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  const onVisibility = () => {
    if (!document.hidden) start();
    else stop();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const intersection = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !document.hidden) start();
      else stop();
    },
    { threshold: 0 },
  );
  intersection.observe(section);

  window.addEventListener("resize", resize);

  resize();

  if (frozen) {
    // Poster frame: settle the field along the idle path, then render once.
    const field = fluid as FluidField | null;
    const target = poster ?? 2.4;
    field?.warmUp(target, (progress) => {
      const x = 0.1 + progress * 0.8;
      const y = 0.5 + Math.sin(progress * Math.PI) * 0.2;
      field.splat(x, y, 0.0055, 0, 0.045, 0.0019, dyeForStroke(0.0055, 0));
    });
    draw(target);
  }

  return {
    start,
    stop,
    setPointer(x, y) {
      pointer.x = clamp01(x);
      pointer.y = clamp01(y);
      pointerMoved = true;
    },
    getMetrics,
    dispose() {
      disposed = true;
      stop();
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", onLost);
      fluid?.dispose();
      material.dispose();
      quad.dispose();
      renderer.dispose();
      delete canvas.dataset.running;
    },
  };
}