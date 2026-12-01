import { notFound } from "next/navigation";

import { copy } from "@/content/copy";
import { getNextProject, getProject, getProjects } from "@/content/projects";
import ChapterLabel from "@/features/ui/ChapterLabel";
import LinkLine from "@/features/ui/LinkLine";
import NextProject from "@/features/ui/NextProject";
import PageFrame from "@/features/ui/PageFrame";
import DirectionalTransition from "@/features/transition/DirectionalTransition";
import TextReveal from "@/features/ui/TextReveal";
import { formatNumber } from "@/features/ui/editorial";
import { chapterFrame, displayTitle } from "@/features/ui/styles";
import PageTitle from "@/features/motion/PageTitle";
import { pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import JsonLd from "@/features/seo/JsonLd";
import ProjectMediaStream from "@/features/work/ProjectMediaStream";
import Line from "@/features/motion/Line";

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const project = getProject(slug);

  if (!project) return {};

  return pageMetadata({
    title: project.title,
    description: project.tagline,
    path: `/work/${slug}`,
    image: `/og/${project.slug}.jpg`,
    imageAlt: `${project.title} — project cover`,
  });
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;

  const project = getProject(slug);
  if (!project) notFound();

  const next = getNextProject(slug);
  const yearLabel = /^\d+$/.test(project.year)
    ? formatNumber(Number(project.year))
    : project.year;

  return (
    <DirectionalTransition>
    <PageFrame
      className={`${chapterFrame} section-pad`}
    >
      <article>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: project.title,
            description: project.tagline,
            url: `${siteUrl()}/work/${project.slug}`,
            image: `${siteUrl()}/og/${project.slug}.jpg`,
            creator: { "@type": "Person", name: "Abdelrhman Samy" },
            dateCreated: project.year,
            keywords: [project.role, ...project.stack].join(", "),
          }}
        />
        <header>
          <div className="chapter-open">
          <ChapterLabel>{copy.project.caseStudy}</ChapterLabel>

          <PageTitle>
            <TextReveal as="h1" className={`${displayTitle} mt-[var(--space-2)] uppercase`}>
              {project.title}
            </TextReveal>
          </PageTitle>

          <TextReveal as="p" cursor="emphasis" className="m-0 mt-[var(--space-3)] max-w-[44ch] text-lede leading-[1.6] text-warm">
            {project.tagline}
          </TextReveal>

          </div>

          <Line
            as="dl"
            edge="y"
            className="mt-[var(--space-5)] grid grid-cols-2 gap-x-[var(--space-3)] gap-y-[var(--space-4)] border-y py-[var(--space-3)] md:grid-cols-4"
          >
            <div className="flex flex-col gap-[var(--space-1)]">
              <dt className="ui-label">
                <TextReveal as="span" split="words">{copy.project.role}</TextReveal>
              </dt>
              <dd className="m-0">
                <TextReveal as="span" split="words">{project.role}</TextReveal>
              </dd>
            </div>
            <div className="flex flex-col gap-[var(--space-1)]">
              <dt className="ui-label">
                <TextReveal as="span" split="words">{copy.project.year}</TextReveal>
              </dt>
              <dd className="m-0">
                <TextReveal as="span" split="words">{yearLabel}</TextReveal>
              </dd>
            </div>
            <div className="flex flex-col gap-[var(--space-1)]">
              <dt className="ui-label">
                <TextReveal as="span" split="words">{copy.project.stack}</TextReveal>
              </dt>
              <dd className="m-0" dir="ltr">
                <TextReveal as="span" split="words">
                  {project.stack.length > 0 ? project.stack.join(" · ") : "—"}
                </TextReveal>
              </dd>
            </div>
            <div className="flex flex-col gap-[var(--space-1)]">
              <dt className="ui-label">
                <TextReveal as="span" split="words">Link</TextReveal>
              </dt>
              <dd className="m-0">
                {project.url ? (
                  <LinkLine
                    href={project.url}
                    external
                    className="inline-flex  items-center gap-[var(--space-1)]"
                  >
                    <TextReveal as="span" split="words">
                      {copy.project.visit}
                    </TextReveal>
                    <span aria-hidden="true">↗</span>
                  </LinkLine>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </Line>

        </header>

        <ProjectMediaStream
          blocks={project.blocks}
          title={project.title}
          url={project.url}
          className="mt-[var(--space-6)]"
        />

        {/*
          The meta row scrolls away on a long case study, so the live site is
          repeated once at the end as a real action — not the 14px orphan the
          audit found.
        */}
        {project.url ? (
          <Line edge="top" className="mt-[var(--space-7)] flex justify-end border-t pt-[var(--space-3)]">
            <LinkLine
              href={project.url}
              external
              className="inline-flex min-h-11 items-center w-max justify-end text-lede"
            >
              <TextReveal as="span" split="words">
                {copy.project.visit}
              </TextReveal>
              <span aria-hidden="true" className="ms-2">
                ↗
              </span>
            </LinkLine>
          </Line>
        ) : null}
      </article>

      <div className="mt-[var(--space-7)]">
        <NextProject project={next} label={copy.project.next} />
      </div>
    </PageFrame>
    </DirectionalTransition>
  );
}
