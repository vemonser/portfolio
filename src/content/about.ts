/**
 * About-page data.
 *
 * The page renders only the sections that have data, so nothing here is a
 * placeholder on screen. `timeline` is authored in display order: newest
 * first. Project entries name a project slug and inherit its title, year,
 * role and tagline; add `summary` only when the project's own line is not
 * what you did. Fill `cv` when it is real.
 */
export type TimelineEntry =
  | {
      kind: "work";
      /** e.g. "2024 — Present" */
      period: string;
      role: string;
      company: string;
      /** One line: what was built, not a list of duties. */
      summary: string;
    }
  | {
      kind: "project";
      /** A slug from src/content/projects. An unknown slug is dropped. */
      slug: string;
      /** Optional: what you did. Falls back to the project's tagline. */
      summary?: string;
    };
export type StackGroup = {
  label: string;
  items: string[];
};

export const aboutData: {
  timeline: TimelineEntry[];
  stack: StackGroup[];
  /** Path to a PDF in /public, or "" to hide the link. */
  cv: string;
} = {
  timeline: [
    { kind: "project", slug: "anom-creative" },
    { kind: "project", slug: "fambam" },
  ],
  stack: [
    { label: "Framework", items: ["Next.js", "React"] },
    { label: "Language", items: ["TypeScript", "CSS"] },
    { label: "Motion", items: ["GSAP", "Lenis", "three.js"] },
    { label: "Styling", items: ["Tailwind CSS", "Design tokens"] },
  ],
  cv: "",
};
