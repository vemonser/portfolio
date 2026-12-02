import { copy } from "@/content/copy";
import ContactForm from "@/features/contact/ContactForm";
import ChapterLabel from "@/features/ui/ChapterLabel";
import CopyLink from "@/features/ui/CopyLink";
import LinkLine from "@/features/ui/LinkLine";
import PageFrame from "@/features/ui/PageFrame";
import DirectionalTransition from "@/features/transition/DirectionalTransition";
import TextReveal from "@/features/ui/TextReveal";
import {
  bodyMeasure,
  chapterFrame,
  displayStatement,
} from "@/features/ui/styles";
import PageTitle from "@/features/motion/PageTitle";
import Line from "@/features/motion/Line";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: copy.contact.label,
  description: copy.contact.lede,
  path: "/contact",
});

export default function ContactPage() {
  const { contact } = copy;

  return (
    <DirectionalTransition>
    <PageFrame
      className={`${chapterFrame} section-pad`}
    >
      <div className="chapter-open">
        <ChapterLabel index={3}>{contact.label}</ChapterLabel>

        <PageTitle>
          <TextReveal as="h1" className={`${displayStatement} mt-6`}>
            {contact.title}
          </TextReveal>
        </PageTitle>

        <TextReveal
          as="p"
          delay={220}
          className={`${bodyMeasure} mt-6 text-balance text-lede`}
        >
          {contact.lede}
        </TextReveal>
      </div>

      <div className="grid-12 mt-24 items-start">
        <div className="lg:col-span-4">
          <dl className="m-0 flex flex-col gap-12">
            <Line edge="top" className="flex flex-col gap-2 border-t pt-4">
              <dt className="ui-label">
                <TextReveal as="span" split="words">{contact.emailLabel}</TextReveal>
              </dt>
              <dd className="m-0 break-words text-lede [overflow-wrap:anywhere]">
                <CopyLink
                  href={`mailto:${contact.email}`}
                  className="inline-flex min-h-11 scroll-mt-[8rem] items-center"
                  reveal
                >
                  {contact.email}
                </CopyLink>
              </dd>
            </Line>

            <Line edge="top" className="flex flex-col gap-2 border-t pt-4">
              <dt className="ui-label">
                <TextReveal as="span" split="words">{contact.phoneLabel}</TextReveal>
              </dt>
              <dd
                className="m-0 text-lede"
                dir="ltr"
              >
                <LinkLine
                  href={contact.phoneHref}
                  external
                  className="inline-flex min-h-11 scroll-mt-[8rem] items-center"
                >
                  {contact.phone}
                </LinkLine>
              </dd>
            </Line>
          </dl>
        </div>

        <div className="lg:col-span-7 lg:col-start-6">
          <ContactForm to={contact.email} labels={contact.form} />
        </div>
      </div>
    </PageFrame>
    </DirectionalTransition>
  );
}
