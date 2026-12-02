import type { ComponentType } from "react";

import CalmMotion from "./calm-motion.mdx";
import TwoDirections from "./two-directions.mdx";
import PlaceholderLaunch from "./placeholder-launch.mdx";
import PlaceholderMotion from "./placeholder-motion.mdx";
import { generatedPosts } from "./posts.generated";

export type BlogPost = {
  slug: string;
  /** ISO date, sortable. Display formatting lives in features/blog/format. */
  date: string;
  title: string;
  summary: string;
  tags: string[];
  /** Optional project this post relates to (a project slug). */
  projectSlug?: string;
  /** Drafts are visible in development, excluded in production. */
  draft: boolean;
  cover?: string;
  /** Computed from the body length. */
  readingMinutes: number;
  Content: ComponentType;
};

/** The MDX component for each post, keyed by slug. */
const CONTENT: Record<string, ComponentType> = {
  "two-directions": TwoDirections,
  "calm-motion": CalmMotion,
  "placeholder-launch": PlaceholderLaunch,
  "placeholder-motion": PlaceholderMotion,
};

const all: BlogPost[] = generatedPosts.map((meta) => ({
  slug: meta.slug,
  date: meta.date,
  title: meta.title,
  summary: meta.summary,
  tags: meta.tags,
  projectSlug: meta.projectSlug,
  draft: meta.draft,
  cover: meta.cover,
  readingMinutes: meta.readingMinutes,
  Content: CONTENT[meta.slug] ?? (() => null),
}));

const isDev = process.env.NODE_ENV === "development";

/** Published posts, newest first. Drafts are included only in development. */
export function getPosts(): BlogPost[] {
  return all
    .filter((post) => isDev || !post.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): BlogPost | undefined {
  return all.find((post) => post.slug === slug);
}

/** True when a post must not be served publicly (a draft in production). */
export function isDraft(post: BlogPost): boolean {
  return post.draft && !isDev;
}