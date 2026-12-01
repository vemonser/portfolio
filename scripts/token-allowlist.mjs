/**
 * Reviewed exceptions to the raw-length rule in `check-tokens.mjs`.
 *
 * Each entry is a decision, not a shortcut: `file` is repo-relative and `value`
 * is the bracketed arbitrary value exactly as the check reports it. One entry
 * covers every occurrence of that value in that file.
 *
 * Keep this list short. A new entry needs a reason a reviewer would accept.
 */

export const ALLOWLIST = [
  // A honeypot must sit outside every layout box; any in-flow position would
  // be reachable by a bot that skips the hidden input.
  {
    file: "src/features/contact/ContactForm.tsx",
    value: "[9999px]",
    reason: "off-screen honeypot",
  },

  // A scroll offset that clears the sticky header, kept just above its
  // tallest state.
  {
    file: "src/app/contact/page.tsx",
    value: "[8rem]",
    reason: "sticky header clearance",
  },

  // Lab prototypes are not the site: they are fixed-size canvases for motion
  // studies, so a pixel width is the point rather than a drift.
  {
    file: "src/app/lab/page.tsx",
    value: "[1100px]",
    reason: "lab canvas width",
  },
  {
    file: "src/features/lab/CursorReadout.tsx",
    value: "[7rem]",
    reason: "lab overlay placement",
  },
  {
    file: "src/features/lab/CursorReadout.tsx",
    value: "[calc(100dvh-2rem)]",
    reason: "lab overlay height",
  },
  {
    file: "src/features/lab/CursorReadout.tsx",
    value: "[min(20rem,calc(100vw-2rem))]",
    reason: "lab overlay width",
  },

  // Browser chrome is a drawing of a browser, not site layout: the button
  // strip and the address bar's share of the width belong to the illustration.
  {
    file: "src/features/work/BrowserFrame.tsx",
    value: "[0.16rem]",
    reason: "browser chrome button strip",
  },
  {
    file: "src/features/work/BrowserFrame.tsx",
    value: "[2.6rem]",
    reason: "browser chrome button strip",
  },

  // Optical alignment of the timeline node against the year's first line, and
  // two one-off gaps in the archive stream. Each is a single value with no
  // second caller, so a token would be a name used once.
  {
    file: "src/features/about/TimelineList.tsx",
    value: "[1.4rem]",
    reason: "timeline node baseline offset",
  },
  {
    file: "src/features/ui/PostIndex.tsx",
    value: "[0.6rem]",
    reason: "archive row gap",
  },
  {
    file: "src/features/work/ProjectMediaStream.tsx",
    value: "[0.9rem]",
    reason: "stream heading offset",
  },
];