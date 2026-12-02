/**
 * About-page data.
 *
 * The page renders only the sections that have data, so nothing here is a
 * placeholder on screen. `timeline` is authored in display order: oldest
 * first, so the rail reads down the page from where it started. Project
 * entries name a project slug and inherit its title, year and capture; add
 * `summary` only when the project's own line is not what you did. Fill `cv`
 * when it is real.
 */
export type TimelineEntry =
  | {
      kind: "work";
      /** The display line: e.g. "2024 — 2025". */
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
    {
      kind: "work",
      period: "2023 — 2025",
      role: "Frontend Developer",
      company: "OnCreation",
      summary:
        "Sole developer on Assets, a real-estate platform with Mapbox GL, TanStack Query and a Next.js 13 → 14 upgrade.",
    },
    {
      kind: "work",
      period: "2024 — 2025",
      role: "Frontend Developer",
      company: "ShiftCode",
      summary:
        "21 production sites for Jordanian government and public-sector clients, each with parallel Arabic/English page pairs.",
    },
    {
      kind: "project",
      slug: "anom-creative",
      summary:
        "Animated agency site on Next.js 16 with three.js, GSAP and a custom cursor system.",
    },
    {
      kind: "work",
      period: "2026",
      role: "Frontend Developer",
      company: "Personal project",
      summary:
        "A 16-module Angular back-office and a Spring Boot API for an Arabic/English commerce platform, built solo.",
    },
    {
      kind: "work",
      period: "2026 — Present",
      role: "Frontend Developer",
      company: "Self-employed",
      summary:
        "Arabic and English sites on Next.js 16 — Al Ghaith, Anom Creative, Advrt and FamBam — shipped direct with clients.",
    },
  ],
  stack: [
    { label: "Framework", items: ["Next.js", "React"] },
    { label: "Language", items: ["TypeScript", "CSS"] },
    { label: "Motion", items: ["GSAP", "Lenis", "three.js"] },
    { label: "Styling", items: ["Tailwind CSS", "Design tokens"] },
  ],
  // Placeholder path: drop the real PDF at public/cv.pdf. The About page
  // renders the Download CV link only when this is non-empty.
  cv: "/cv.pdf",
};