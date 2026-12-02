import Link from "next/link";

import type { BlogPost } from "@/content/blog/posts";
import { formatPostDate } from "@/features/blog/format";

import TextReveal from "./TextReveal";
import { formatNumber } from "./editorial";
import Line from "@/features/motion/Line";

type Props = {
  posts: BlogPost[];
  /** Localized empty state, printed when the archive has no posts. */
  empty: string;
};

/**
 * The blog archive as an editorial index: a numbered column of dates, then the
 * title and excerpt at reading width. The whole row is one link — the title is
 * stretched over the row rather than repeating a "read more" affordance.
 *
 * The existing order (newest first) and copy are preserved.
 */
export default function PostIndex({ posts, empty }: Props) {
  if (posts.length === 0) {
    return (
      <TextReveal
        as="p"
        className="m-0 max-w-[46ch] text-lede leading-[1.7] text-fg-muted"
      >
        {empty}
      </TextReveal>
    );
  }

  return (
    <Line as="ol" edge="top" className="m-0 list-none border-t p-0">
      {posts.map((post, index) => (
        <li key={post.slug}>
          <Line
            edge="bottom"
            index={index}
            className="group relative grid gap-4 border-b py-12 md:grid-cols-[7rem_minmax(0,1fr)] md:gap-x-24"
          >
            <div className="flex items-baseline gap-4 font-label text-t-14 uppercase tracking-[var(--track)] text-warm md:flex-col md:items-start">
              <span className="text-warm">
                {formatNumber(index + 1, { pad: 2 })}
              </span>
              <time dateTime={post.date} className="whitespace-nowrap">
                {formatPostDate(post.date)}
              </time>
            </div>

            <div className="flex flex-col gap-[0.6rem]">
              <h2 className="m-0">
                <Link
                  href={`/blog/${post.slug}`}
                  className="font-display text-display-3 font-semibold text-bone no-underline transition-colors duration-[var(--dur-base)] after:absolute after:inset-0 after:content-[''] group-hover:text-lime group-focus-within:text-lime"
                  transitionTypes={["nav-forward"]}
                >
                  <TextReveal as="span" split="words">
                    {post.title}
                  </TextReveal>
                </Link>
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-label text-t-12 uppercase tracking-[var(--track)] text-warm">
                {post.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
                <span className="text-fg-subtle">
                  {post.readingMinutes} min read
                </span>
              </div>

              <TextReveal
                as="p"
                className="m-0 max-w-[54ch] text-body leading-[1.7] text-fg-muted"
              >
                {post.summary}
              </TextReveal>
            </div>
          </Line>
        </li>
      ))}
    </Line>
  );
}
