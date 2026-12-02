import { projects } from "./projects";
import type { Project } from "./types";

export type { Project } from "./types";

const isDev = process.env.NODE_ENV === "development";

/** Published projects. Drafts are included only in development. */
export function getProjects(): Project[] {
  return projects.filter((project) => isDev || !project.draft);
}

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

/** True when a project must not be served publicly (a draft in production). */
export function isDraftProject(project: Project): boolean {
  return Boolean(project.draft) && process.env.NODE_ENV !== "development";
}

/** The chain link at the end of a case study, wrapping around at the end. */
export function getNextProject(slug: string): Project {
  const list = getProjects();
  const index = list.findIndex((project) => project.slug === slug);
  return list[(index + 1) % list.length];
}