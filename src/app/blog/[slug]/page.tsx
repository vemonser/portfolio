import { notFound } from "next/navigation";

import { copy } from "@/content/copy";
import { getPost, getPosts, isDraft } from "@/content/blog/posts";
import { getProject } from "@/content/projects";
import { formatPostDate } from "@/features/blog/format";
import { MdxProvider } from "@/features/blog/mdx-components";
import ChapterLabel from "@/features/ui/ChapterLabel";
import LinkLine from "@/features/ui/LinkLine";
import NextPost from "@/features/ui/NextPost";
import PageFrame from "@/features/ui/PageFrame";
import DirectionalTransition from "@/features/transition/DirectionalTransition";
import Prose from "@/features/ui/Prose";
import TextReveal from "@/features/ui/TextReveal";
import Line from "@/features/motion/Line";
import { chapterFrame, displayArticle } from "@/features/ui/styles";
import PageTitle from "@/features/motion/PageTitle";
import { pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import JsonLd from "@/features/seo/JsonLd";

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);

  if (!post) return {};

  return pageMetadata({
    title: post.title,
    description: post.summary,
    path: `/blog/${slug}`,
    image: null,
    type: "article",
    publishedTime: post.date,
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;

  const post = getPost(slug);
  if (!post || isDraft(post)) notFound();

  const { Content } = post;
  const list = getPosts();
  const postIndex = Math.max(
    0,
    list.findIndex((entry) => entry.slug === post.slug),
  );
  const next = list[(postIndex + 1) % list.length];
  const related = post.projectSlug ? getProject(post.projectSlug) : undefined;

  return (
    <DirectionalTransition>
    <PageFrame
      className={`${chapterFrame} section-pad`}
    >
      <div className="max-w-[var(--measure-body)]">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.summary,
            datePublished: post.date,
            author: { "@type": "Person", name: "Abdelrhman Samy" },
            publisher: { "@type": "Person", name: "Abdelrhman Samy" },
            mainEntityOfPage: `${siteUrl()}/blog/${post.slug}`,
            image: `${siteUrl()}/blog/${post.slug}/opengraph-image`,
          }}
        />
        <div className="chapter-open">
          <div className="flex flex-col gap-6">
            <ChapterLabel index={postIndex}>{copy.blogPage.label}</ChapterLabel>

            <PageTitle>
              <TextReveal as="h1" className={`${displayArticle}`}>
                {post.title}
              </TextReveal>
            </PageTitle>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-label text-t-14 uppercase tracking-[var(--track)] text-warm">
              {post.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
              <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              <span className="text-fg-subtle">
                {post.readingMinutes} min read
              </span>
            </div>

            <TextReveal
              as="p"
              className="m-0 max-w-[52ch] text-lede text-fg-muted"
            >
              {post.summary}
            </TextReveal>
          </div>
        </div>

        <Prose className="mt-16">
          <MdxProvider>
            <Content />
          </MdxProvider>
        </Prose>

        {related ? (
          <Line edge="top" className="mt-16 border-t pt-6">
            <p className="ui-label m-0">{copy.blogPost.related}</p>
            <LinkLine
              href={`/work/${related.slug}`}
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-lede text-bone transition-colors duration-200 hover:text-lime"
              transitionType="nav-forward"
            >
              {related.title}
              <span aria-hidden="true">↗</span>
            </LinkLine>
          </Line>
        ) : null}

        <div className="mt-24">
          <NextPost
            slug={next.slug}
            title={next.title}
            readingMinutes={next.readingMinutes}
            label={copy.blogPost.next}
          />
        </div>

        <Line edge="top" className="mt-12 border-t pt-6">
          <LinkLine
            href="/blog"
            className="inline-flex min-h-11 items-center"
            transitionType="nav-back"
          >
            {copy.blogPost.back}
          </LinkLine>
        </Line>
      </div>
    </PageFrame>
    </DirectionalTransition>
  );
}