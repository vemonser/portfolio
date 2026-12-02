/**
 * The site's copy, in one place. The project was bilingual and used a
 * translation runtime; it is now a single English product, so the strings are
 * a typed object rather than a locale-keyed catalogue. Editing copy never
 * requires touching a component.
 *
 * The fields that state the role (meta description, hero name, About subtitle,
 * footer line) are derived from `siteConfig`, the single source of truth, so
 * the wording can never drift.
 */

import { siteConfig } from "./site-config";

/** Spelled-out counts read as editorial; digits read as a dashboard. */
const COUNT_WORDS = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
] as const;

function countWord(count: number): string {
  return COUNT_WORDS[count] ?? String(count);
}

export const copy = {
  meta: {
    title: "Abdelrhman",
    description: siteConfig.metaDescription,
  },

  hero: {
    name: siteConfig.roleLabel,
    available: "Available for work",
    location: "Cairo, Egypt",
  },

  nav: {
    open: "Open navigation",
    close: "Close navigation",
    navigation: "Navigation",
    home: "Home",
    work: "Work",
    blog: "Blog",
    about: "About",
    contact: "Contact",
  },

  cta: {
    label: "Contact",
    title: "Let’s work together",
    button: "Get in touch",
    emailLabel: "Email",
    phoneLabel: "WhatsApp",
    email: "abdelrhmansamymoh@gmail.com",
    phone: "01016669171",
    phoneHref: "https://wa.me/201016669171",
  },

  footer: {
    navigation: "Navigation",
    socials: "Socials",
    edition: siteConfig.footerLine,
    localTime: "Local time",
  },

  intro: {
    label: "Introduction",
    statement:
      "I design and build fast interfaces that feel inevitable — precise in structure, alive in movement.",
    body: "A software developer working between Cairo and the web. I care about the quiet details: a paragraph that holds together when the column narrows, a transition that settles instead of bouncing, a page that opens before you notice it.",
  },

  workSection: {
    label: "Selected work",
    more: "See all projects",
  },

  workPage: {
    label: "Archive",
    title: "Work",
    description:
      "Selected client work — each project built around a single idea, executed until it stops needing explanation.",
    /** The count lives in the data, never in the sentence. */
    lede: (count: number) =>
      `${countWord(count)} selected projects — each one built around a single idea, executed until it stops needing explanation.`,
  },

  project: {
    caseStudy: "Case study",
    role: "Role",
    year: "Year",
    stack: "Stack",
    next: "Next project",
    visit: "Visit site",
  },

  about: {
    label: "About",
    title: "Abdelrhman",
    lede: siteConfig.aboutSubtitle,
    portraitAlt: "Portrait of Abdelrhman Samy",
    initial: "A",
    paragraphs: [
      "I build interfaces for the web, mostly in Next.js and TypeScript, with a soft spot for the parts most people never notice: how a page behaves on a slow connection, how a sentence reads at 320 pixels, how a hover state settles.",
      "My work sits between design and engineering. I like starting from structure — the hierarchy, the reading order, the empty states — and only then deciding what moves.",
      "Away from the screen I read too much about typography and spend too long in bookshops. Both find their way back into the work.",
    ],
    servicesLabel: "What I do",
    services: [
      {
        title: "Web development",
        body: "Next.js, React and TypeScript, built to stay fast as the content grows.",
      },
      {
        title: "Interface design",
        body: "Hierarchy first. Layouts that survive real copy at every width.",
      },
      {
        title: "Motion",
        body: "CSS-first choreography, with WebGL only where it earns its weight.",
      },
      {
        title: "Performance",
        body: "Core Web Vitals treated as design constraints, not a cleanup pass.",
      },
    ],
  },

  contact: {
    label: "Contact",
    title: "Let’s work together",
    lede: "Tell me what you are building. A short note is enough — I answer every message.",
    detailsLabel: "Direct",
    emailLabel: "Email",
    phoneLabel: "WhatsApp",
    email: "abdelrhmansamymoh@gmail.com",
    phone: "01016669171",
    phoneHref: "https://wa.me/201016669171",
    form: {
      name: "Name",
      email: "Email",
      message: "Message",
      send: "Send message",
      hint: "I usually reply within two working days.",
      subjectPrefix: "Project enquiry from",
      requiredName: "Please add your name.",
      requiredEmail: "Please add an email address.",
      invalidEmail: "That email address does not look right.",
      requiredMessage: "Please write a message.",
      sending: "Sending…",
      sent: "Your message is on its way.",
      ready: "Your message is ready. Open your mail app to send it.",
      openMail: "Open mail app",
      failed: "Something went wrong. Your message is still here — try again.",
      privacy: "Your details are used only to reply to this enquiry.",
      verifyRequired: "Please complete the human verification.",
    },
  },

  blogPage: {
    label: "Writing",
    title: "Blog",
    lede: "Notes on building for the web — typography, motion, and the parts nobody photographs.",
    empty: "The first posts are being written.",
  },

  blogPost: {
    back: "All posts",
    next: "Next post",
    related: "Related project",
  },
} as const;

export type Copy = typeof copy;
