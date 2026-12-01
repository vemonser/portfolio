import type { TimelineEntry } from "@/content/about";
import { getProject } from "@/content/projects";

export type TimelineItem = {
  kind: TimelineEntry["kind"];
  /** The display number: a period for work, a year for a project. */
  period: string;
  title: string;
  /** The company (work) or the project's role (project). */
  org?: string;
  summary: string;
  /** Project entries only: the case-study route. */
  href?: string;
  /** Project entries only: the real capture, when the project has one. */
  image?: string;
  imageAlt?: string;
};

/**
 * Turns authored entries into what the timeline renders.
 *
 * An entry that names a project that no longer exists is dropped rather than
 * rendered as a broken link. The order of the survivors is the order authored,
 * never parsed from the strings.
 */
export function resolveTimeline(
  entries: readonly TimelineEntry[],
): TimelineItem[] {
  const items: TimelineItem[] = [];

  for (const entry of entries) {
    if (entry.kind === "work") {
      items.push({
        kind: "work",
        period: entry.period,
        title: entry.role,
        org: entry.company,
        summary: entry.summary,
      });
      continue;
    }

    const project = getProject(entry.slug);
    if (!project) continue;

    items.push({
      kind: "project",
      period: project.year,
      title: project.title,
      org: project.role,
      summary: entry.summary ?? project.tagline,
      href: `/work/${project.slug}`,
      image: project.image,
      imageAlt: project.image ? `${project.title} — homepage` : undefined,
    });
  }

  return items;
}
