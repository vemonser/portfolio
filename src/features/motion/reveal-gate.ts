/**
 * One gate for the content entrance.
 *
 * The page loader and the route curtain both cover the page. The gate stays
 * closed until the covering surface is fully gone — on a direct load that is
 * the loader; on a navigation that is the curtain after its exit. `settleOpen`
 * then starts the one content clock, and every component subscribes to it.
 * Nothing animates underneath a transition.
 */
import { startRevealClock } from "./reveal-progress";

const HOLD_MS = 0;
/** Loader and curtain both have their own safety nets; this is the last one. */
const MAX_WAIT_MS = 12_000;
const CURTAIN_SELECTOR = ".route-curtain";

let open = false;
let openPromise: Promise<void> | null = null;
let resolveOpen: (() => void) | null = null;
let holdTimer = 0;
let waitTimer = 0;
let started = false;

function pageLoading(): boolean {
  return document.documentElement.dataset.pageLoader === "run";
}

function curtainActive(): boolean {
  const curtain = document.querySelector<HTMLElement>(CURTAIN_SELECTOR);
  // The gate stays closed for the whole exit: the content is parked while
  // the curtain is painted and only starts when it is fully gone.
  return curtain?.dataset.active === "true";
}

function blocked(): boolean {
  return pageLoading() || curtainActive();
}

function settleOpen() {
  if (holdTimer) {
    window.clearTimeout(holdTimer);
    holdTimer = 0;
  }
  if (waitTimer) {
    window.clearTimeout(waitTimer);
    waitTimer = 0;
  }
  open = true;
  startRevealClock();
  const resolve = resolveOpen;
  resolveOpen = null;
  openPromise = null;
  resolve?.();
}

function closeGate() {
  open = false;
  if (holdTimer) {
    window.clearTimeout(holdTimer);
    holdTimer = 0;
  }
}

function scheduleOpen() {
  if (open || holdTimer || blocked()) return;

  holdTimer = window.setTimeout(() => {
    holdTimer = 0;
    if (blocked()) {
      closeGate();
      return;
    }
    settleOpen();
  }, HOLD_MS);
}

function evaluate() {
  if (blocked()) {
    closeGate();
    return;
  }
  scheduleOpen();
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;

  evaluate();

  new MutationObserver(evaluate).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-page-loader"],
  });

  // The curtain is rendered by the root layout, but never assume it is there
  // on the first effect: watch for it and attach the moment it appears, so a
  // navigation that starts before hydration is still gated.
  let curtainObserver: MutationObserver | null = null;
  const watchCurtain = () => {
    if (curtainObserver) return;
    const curtain = document.querySelector<HTMLElement>(CURTAIN_SELECTOR);
    if (!curtain) return;
    curtainObserver = new MutationObserver(evaluate);
    curtainObserver.observe(curtain, {
      attributes: true,
      attributeFilter: ["data-active", "data-exiting"],
    });
    evaluate();
  };

  watchCurtain();
  new MutationObserver(watchCurtain).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  // A stuck loader or curtain must never leave the content invisible.
  waitTimer = window.setTimeout(() => {
    waitTimer = 0;
    if (!open) settleOpen();
  }, MAX_WAIT_MS);
}

/**
 * Resolves once the loader/curtain are gone and the empty beat has passed.
 * Safe to call from every reveal; the work is shared.
 */
export function whenRevealGateOpen(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();

  start();

  if (open) return Promise.resolve();
  if (!openPromise) {
    openPromise = new Promise<void>((resolve) => {
      resolveOpen = resolve;
    });
  }
  return openPromise;
}
