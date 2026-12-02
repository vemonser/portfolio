/**
 * The site's identity, in one place.
 *
 * This is the single source of truth for the copy that states who I am and
 * what I do. Every surface that describes my role — the document title, the
 * JSON-LD job title, the hero note, the About subtitle, the meta description,
 * the footer line — reads from here, so the wording can never drift.
 *
 * Edit `role` and the derived lines follow; nothing else states the role in
 * its own words.
 */
const role = "Frontend developer";

export const siteConfig = {
  /** The role label, used everywhere the site states what I do. */
  roleLabel: role,

  /**
   * The hero headline, verbatim. Line one ends with a non-breaking hyphen
   * (U+2011) so "MULTI‑DISCIPLINARY" can never split at the hyphen; the glyph
   * is identical to a plain hyphen, so the composition is unchanged.
   */
  heroHeadline: ["MULTI\u2011", "DISCIPLINARY", "DEVELOPER"],

  /**
   * The hero note, as the composition's display lines. Line two is the role,
   * upper-cased to match the note's setting. Screen readers get the lines
   * joined with spaces.
   */
  heroDescription: [
    "ABDELRHMAN SAMY IS A",
    role.toUpperCase(),
    "BUILDING FAST, PRECISE",
    "INTERFACES FOR THE WEB.",
    "BASED IN CAIRO.",
  ],

  /** The About page subtitle, under the name. */
  aboutSubtitle: `${role} focused on the places where design, code and language meet.`,

  /** The meta description, used on the home route and inherited defaults. */
  metaDescription: `${role} building fast, precise interfaces for the web.`,

  /** The footer's edition / signature line. */
  footerLine: "2026 © Edition",

  /**
   * Optional "Back end" line for the About ▸ Stack section. Rendered only when
   * non-empty; empty string = nothing rendered.
   */
  backendLine: "Spring Boot · PostgreSQL · Redis",
} as const;

export type SiteConfig = typeof siteConfig;