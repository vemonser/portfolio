import { copy } from "@/content/copy";
import ChapterLabel from "@/features/ui/ChapterLabel";
import CopyLink from "@/features/ui/CopyLink";
import LinkLine from "@/features/ui/LinkLine";
import TextReveal from "@/features/ui/TextReveal";
import RoundButton from "@/features/ui/RoundButton";
import { displayCta } from "@/features/ui/styles";
import Line from "@/features/motion/Line";


/**
 * The closing chapter, present on every route except Contact. It is composed
 * like the rest of the site — a label, a display sentence, then the two real
 * ways to reach the owner — rather than a floating pill above the footer.
 */
export default function ContactCta() {
  const { cta } = copy;

  return (
    <Line
      as="section"
      edge="top"
      aria-labelledby="cta-title"
      data-section="contact-cta"
      className="page-shell section-pad border-t"
    >
      <div>
        <ChapterLabel>{cta.label}</ChapterLabel>

        <TextReveal
          id="cta-title"
          as="h2"
          className={`${displayCta} mt-6 max-w-[18ch]`}
        >
          {cta.title}
        </TextReveal>
      </div>

      <div className="mt-24 grid items-start gap-12 md:grid-cols-[minmax(0,1fr)_auto] md:gap-40">
        <div>
          <dl className="m-0 flex flex-col gap-6">
            <Line
              edge="top"
              index={0}
              className="flex flex-col gap-2 border-t pt-4"
            >
              <dt className="ui-label">
                <TextReveal as="span" split="words">
                  {cta.emailLabel}
                </TextReveal>
              </dt>
              <dd className="contact-cta__value m-0 break-words [overflow-wrap:anywhere]">
                <CopyLink
                  href={`mailto:${cta.email}`}
                  className="inline-flex min-h-11 items-center"
                  reveal
                >
                  {cta.email}
                </CopyLink>
              </dd>
            </Line>

            <Line
              edge="top"
              index={1}
              className="flex flex-col gap-2 border-t pt-4"
            >
              <dt className="ui-label">
                <TextReveal as="span" split="words">
                  {cta.phoneLabel}
                </TextReveal>
              </dt>
              <dd className="contact-cta__value m-0" dir="ltr">
                <LinkLine
                  href={cta.phoneHref}
                  external
                  className="inline-flex min-h-11 items-center"
                >
                  {cta.phone}
                </LinkLine>
              </dd>
            </Line>
          </dl>
        </div>

        <div className="justify-self-start md:justify-self-end">
          <RoundButton href="/contact" label={cta.button} />
        </div>
      </div>
    </Line>
  );
}
