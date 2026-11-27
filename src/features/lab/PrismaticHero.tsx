import { copy } from "@/content/copy";
import { ArrowDown } from "@/features/ui/Arrow";
import PageTitle from "@/features/motion/PageTitle";

import PrismaticSlats from "./PrismaticSlats";
import "@/features/hero/hero.css";

const HEADLINE = ["MULTI-", "DISCIPLINARY", "DEVELOPER"] as const;

/**
 * The note is the composition's right-hand column. The words are the lab's
 * existing sentence, untouched; only the line breaks are gone, because a real
 * column must be allowed to set its own measure.
 */
const NOTE =
  "Abdelrhman Samy is a software developer building fast, precise interfaces for the web. Based in Cairo.";

/**
 * The home hero's exact layout — same `hero-home` classes, same headline, note
 * and meta row, sharing `hero.css` — with the Prismatic Slats clone standing in
 * for the production canvas behind the text. This is the review surface for the
 * lab variant; the live hero is untouched.
 */
export default function PrismaticHero() {
  return (
    <section id="hero" className="hero-home" aria-labelledby="hero-title">
      <PrismaticSlats />

      <div className="hero-home__inner page-shell">
        <div className="hero-home__content">
          <PageTitle>
            <h1
              id="hero-title"
              className="hero-home__title"
              aria-label="Multi-disciplinary developer"
            >
              {HEADLINE.map((line) => (
                <span key={line} className="hero-home__line">
                  {line}
                </span>
              ))}
            </h1>
          </PageTitle>

          <p className="hero-home__note">{NOTE}</p>
        </div>

        <div className="hero-home__meta">
          <span>{copy.hero.location}</span>
          <span className="hero-home__status">{copy.hero.available}</span>
          <a href="#intro" className="hero-home__scroll">
            Scroll
            <ArrowDown />
          </a>
        </div>
      </div>
    </section>
  );
}