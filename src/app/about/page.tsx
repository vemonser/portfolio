import { aboutData } from "@/content/about";
import { copy } from "@/content/copy";
import ChapterLabel from "@/features/ui/ChapterLabel";
import LinkLine from "@/features/ui/LinkLine";
import PageFrame from "@/features/ui/PageFrame";
import DirectionalTransition from "@/features/transition/DirectionalTransition";
import SkillMatrix from "@/features/ui/SkillMatrix";
import TextReveal from "@/features/ui/TextReveal";
import { chapterFrame, displaySection, displayTitle } from "@/features/ui/styles";
import PageTitle from "@/features/motion/PageTitle";
import { pageMetadata } from "@/lib/seo";
import PortraitFigure from "@/features/about/PortraitFigure";
import Timeline from "@/features/about/Timeline";
import { resolveTimeline } from "@/features/about/timeline";
import Line from "@/features/motion/Line";

export const metadata = pageMetadata({
  title: copy.about.label,
  description: copy.about.lede,
  path: "/about",
});

const focus = ["Interfaces", "Motion", "Performance"];

const timelineItems = resolveTimeline(aboutData.timeline);

export default function AboutPage() {
  const { stack, cv } = aboutData;

  return (
    <DirectionalTransition>
    <PageFrame
      className={`${chapterFrame} section-pad`}
    >
      <div className="chapter-open">
        <ChapterLabel index={2}>{copy.about.label}</ChapterLabel>

        <PageTitle>
          <TextReveal as="h1" className={`${displayTitle} mt-[var(--space-3)]`}>
            {copy.about.title}
          </TextReveal>
        </PageTitle>

        <TextReveal as="p" cursor="emphasis" className="m-0 mt-[var(--space-3)] max-w-[26ch] font-display text-statement font-medium text-fg">
          {copy.about.lede}
        </TextReveal>
      </div>

      <div className="grid-12 mt-[var(--space-6)] items-start">
        <div className="lg:col-span-7 lg:col-start-1">
          <div className="flex flex-col gap-[var(--space-3)]">
            {copy.about.paragraphs.map((paragraph, index) => (
              <TextReveal
                key={paragraph}
                as="p"
                className={
                  index === 0
                    ? "about-copy m-0 max-w-[var(--measure-body)] text-lede leading-[1.75] text-fg"
                    : "about-copy m-0 max-w-[var(--measure-body)] text-body leading-[1.8] text-fg-muted"
                }
              >
                {paragraph}
              </TextReveal>
            ))}
          </div>

          <Line
      as="aside"
      edge="top"
      aria-label="At a glance"
      className="mt-[var(--space-6)] border-t"
    >
            <dl className="m-0 flex flex-col">
              <Line
                edge="bottom"
                index={0}
                className="flex items-baseline justify-between gap-[var(--space-2)] border-b py-[var(--space-2)]"
              >
                <dt className="ui-label m-0">
                  <TextReveal as="span" split="words">Based in</TextReveal>
                </dt>
                <dd className="m-0 text-t-16">
                  <TextReveal as="span" split="words">{copy.hero.location}</TextReveal>
                </dd>
              </Line>

              <Line
                edge="bottom"
                index={1}
                className="flex items-baseline justify-between gap-[var(--space-2)] border-b py-[var(--space-2)]"
              >
                <dt className="ui-label m-0">
                  <TextReveal as="span" split="words">Status</TextReveal>
                </dt>
                <dd className="m-0 inline-flex items-center gap-[var(--space-1)] text-t-16">
                  <span className="h-[var(--size-dot)] w-[var(--size-dot)] rounded-full bg-lime" aria-hidden="true" />
                  <TextReveal as="span" split="words">{copy.hero.available}</TextReveal>
                </dd>
              </Line>

              <Line
                edge="bottom"
                index={2}
                className="flex items-baseline justify-between gap-[var(--space-2)] border-b py-[var(--space-2)]"
              >
                <dt className="ui-label m-0">
                  <TextReveal as="span" split="words">Focus</TextReveal>
                </dt>
                <dd className="m-0 text-end text-t-16">
                  <TextReveal as="span" split="words">{focus.join(", ")}</TextReveal>
                </dd>
              </Line>
            </dl>

            {cv ? (
              <div className="mt-[var(--space-3)]">
                <LinkLine
                  href={cv}
                  external
                  className="inline-flex min-h-11 items-center text-t-16"
                >
                  Download CV (PDF)
                </LinkLine>
              </div>
            ) : null}
          </Line>
        </div>

        {/* The portrait is the right column's only child and sticks on desktop,
            so the facts never leave a dead area under the paragraphs. */}
        <div className="lg:col-span-4 lg:col-start-9 lg:sticky lg:top-[var(--space-4)]">
          <PortraitFigure />
        </div>
      </div>

      <Timeline items={timelineItems} />

      <div className="mt-[var(--space-8)]">
        <SkillMatrix groups={copy.about.services} label={copy.about.servicesLabel} />
      </div>

      {stack.length > 0 ? (
        <Line
          as="section"
          edge="top"
          aria-labelledby="stack-title"
          data-section="stack"
          className="mt-[var(--space-8)] border-t pt-[var(--space-3)]"
        >
          <TextReveal
            id="stack-title"
            as="h2"
            className={`${displaySection}`}
          >
            Stack
          </TextReveal>

          <dl className="m-0 mt-[var(--space-5)] grid gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-4">
            {stack.map((group, index) => (
              <Line
                edge="top"
                index={index}
                key={group.label}
                className="border-t pt-[var(--space-2)]"
              >
                <dt className="ui-label m-0">
                  <TextReveal as="span" split="words">
                    {group.label}
                  </TextReveal>
                </dt>
                <dd className="m-0 mt-[var(--space-1)] text-t-16 leading-[1.6] text-fg">
                  <TextReveal as="span" split="lines">
                    {group.items.join(" · ")}
                  </TextReveal>
                </dd>
              </Line>
            ))}
          </dl>
        </Line>
      ) : null}
    </PageFrame>
    </DirectionalTransition>
  );
}