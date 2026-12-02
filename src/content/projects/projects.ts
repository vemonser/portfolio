import type { Project } from "./types";

/**
 * Real client work. Each entry links to the live site and uses a capture of it
 * as its media; the description is the site's own published copy, not an
 * invented case study. Blocks can grow as the owner writes them.
 */
export const projects: Project[] = [
  {
    slug: "anom-creative",
    title: "Anom Creative",
    tagline: "Brand systems that think, move and evolve.",
    role: "Development",
    year: "2026",
    descriptor: "Creative studio · Next.js + GSAP",
    stack: ["Next.js", "Tailwind", "GSAP", "Lenis", "SSG"],
    url: "https://anomcreative.com/",
    image: "/work/anom-creative/hero.webp",
    imageHover: "/work/anom-creative/mid-1.webp",
    blocks: [
      {
        kind: "media",
        media: {
          kind: "browser",
          src: "/work/anom-creative/hero.webp",
          alt: "Anom Creative — homepage, desktop",
        },
      },
      {
        kind: "media",
        media: {
          kind: "video",
          src: "/work/anom-creative/anom-motion.mp4",
          poster: "/work/anom-creative/anom-motion.poster.jpg",
          width: 1920,
          height: 1080,
          pinned: true,
          caption: "Anom Creative — motion case-study film",
        },
      },
      {
        kind: "split",
        media: {
          kind: "browser",
          src: "/work/anom-creative/mid-1.webp",
          alt: "Anom Creative — mid-page section, desktop",
        },
        heading: "Overview",
        body: "A multidisciplinary creative studio and strategic branding partner in Cairo — brand strategy, identity systems, motion and digital. Rooted in Cairo, built for the world.",
        side: "end",
      },
      {
        kind: "media",
        media: {
          kind: "phones",
          srcs: [
            "/work/anom-creative/m-1.webp",
            "/work/anom-creative/m-2.webp",
            "/work/anom-creative/m-3.webp",
          ],
          alts: [
            "Anom Creative — homepage, mobile",
            "Anom Creative — mid-page, mobile",
            "Anom Creative — end of page, mobile",
          ],
          // tablet.webp is the same homepage the first phone shows. In a shelf
          // it either repeats a screen or leaves a short device under a gap, so
          // it waits until there is a tablet capture of a different view.
        },
      },
    ],
    cover: { from: "#7a2a12", to: "#0b0b0a" },
    coverAlt: { from: "#0b0b0a", to: "#7a2a12" },
  },
  {
    slug: "fambam",
    title: "FamBam",
    tagline: "We build bold brands for disruptive companies.",
    role: "Development",
    year: "2026",
    descriptor: "Brand agency · Next.js + Payload CMS",
    stack: ["Next.js", "Payload CMS", "Tailwind", "GSAP", "Lenis", "SSG / SSR"],
    url: "https://fambam-chi.vercel.app/",
    image: "/work/fambam/hero.webp",
    imageHover: "/work/fambam/mid-2.webp",
    blocks: [
      {
        kind: "media",
        media: {
          kind: "browser",
          src: "/work/fambam/hero.webp",
          alt: "FamBam — homepage, desktop",
        },
      },
      {
        kind: "media",
        media: {
          kind: "video",
          src: "/work/fambam/fambam-motion.mp4",
          poster: "/work/fambam/fambam-motion.poster.jpg",
          width: 1920,
          height: 1080,
          pinned: true,
          caption: "FamBam — motion case-study film",
        },
      },
      {
        kind: "split",
        media: {
          kind: "browser",
          src: "/work/fambam/mid-2.webp",
          alt: "FamBam — end of page, desktop",
        },
        heading: "Overview",
        body: "Brand strategy, identity and activation for ambitious companies across Egypt, Saudi Arabia and the UAE. A studio specialised in strategy, identity and brand culture.",
        side: "end",
      },
      {
        kind: "media",
        media: {
          kind: "phones",
          srcs: [
            "/work/fambam/m-1.webp",
            "/work/fambam/m-2.webp",
            "/work/fambam/m-3.webp",
          ],
          alts: [
            "FamBam — homepage, mobile",
            "FamBam — mid-page, mobile",
            "FamBam — end of page, mobile",
          ],
        },
      },
    ],
    cover: { from: "#ff5a1f", to: "#f5f1e8" },
    coverAlt: { from: "#f5f1e8", to: "#ff5a1f" },
  },
  {
    slug: "advrt",
    title: "Advrt",
    tagline: "Where innovation meets impact in advertising.",
    role: "Development",
    year: "2026",
    descriptor: "Advertising & fit-out · Next.js + Payload",
    stack: ["Next.js", "Payload CMS", "Tailwind", "GSAP", "Lenis", "SSG / SSR"],
    url: "https://advrt.vercel.app/",
    image: "/work/advrt/hero.webp",
    imageHover: "/work/advrt/mid-1.webp",
    blocks: [
      {
        kind: "media",
        media: {
          kind: "browser",
          src: "/work/advrt/hero.webp",
          alt: "Advrt — homepage, desktop",
        },
      },
      {
        kind: "media",
        media: {
          kind: "video",
          src: "/work/advrt/advrt-motion.mp4",
          poster: "/work/advrt/advrt-motion.poster.jpg",
          width: 1920,
          height: 1080,
          pinned: true,
          caption: "Advrt — motion case-study film",
        },
      },
      {
        kind: "split",
        media: {
          kind: "browser",
          src: "/work/advrt/mid-2.webp",
          alt: "Advrt — end of page, desktop",
        },
        heading: "Overview",
        body: "Advertising, branding, signage and fit-out for brands that want to transform. Photography, visual stories and events that leave a lasting impression.",
        side: "end",
      },
      {
        kind: "media",
        media: {
          kind: "phones",
          srcs: [
            "/work/advrt/m-1.webp",
            "/work/advrt/m-2.webp",
            "/work/advrt/m-3.webp",
          ],
          alts: [
            "Advrt — homepage, mobile",
            "Advrt — mid-page, mobile",
            "Advrt — end of page, mobile",
          ],
        },
      },
    ],
    cover: { from: "#2b2b2b", to: "#0b0b0a" },
    coverAlt: { from: "#0b0b0a", to: "#2b2b2b" },
  },
  {
    slug: "al-ghaith",
    title: "Al Ghaith",
    tagline: "Saudi leaders in central cooling and air-conditioning.",
    role: "Development",
    year: "2026",
    descriptor: "Cooling & HVAC · Next.js + Motion",
    stack: ["Next.js", "Tailwind", "Framer Motion", "SSG"],
    url: "https://alghaithac.com/",
    image: "/work/al-ghaith/hero.webp",
    imageHover: "/work/al-ghaith/mid-1.webp",
    blocks: [
      {
        kind: "media",
        media: {
          kind: "browser",
          src: "/work/al-ghaith/hero.webp",
          alt: "Al Ghaith — homepage, desktop",
        },
      },
      {
        kind: "media",
        media: {
          kind: "video",
          src: "/work/al-ghaith/al-ghaith-motion.mp4",
          poster: "/work/al-ghaith/al-ghaith-motion.poster.jpg",
          width: 1920,
          height: 1080,
          pinned: true,
          caption: "Al Ghaith — motion case-study film",
        },
      },
      {
        kind: "split",
        media: {
          kind: "browser",
          src: "/work/al-ghaith/mid-2.webp",
          alt: "Al Ghaith — end of page, desktop",
        },
        heading: "Overview",
        body: "A Saudi company working in central cooling, maintenance and operation, with more than twenty years of experience and over five hundred client companies across the Kingdom.",
        side: "end",
      },
      {
        kind: "media",
        media: {
          kind: "phones",
          srcs: [
            "/work/al-ghaith/m-1.webp",
            "/work/al-ghaith/m-2.webp",
            "/work/al-ghaith/m-3.webp",
          ],
          alts: [
            "Al Ghaith — homepage, mobile",
            "Al Ghaith — mid-page, mobile",
            "Al Ghaith — end of page, mobile",
          ],
        },
      },
    ],
    cover: { from: "#1b3f9e", to: "#f5f1e8" },
    coverAlt: { from: "#f5f1e8", to: "#1b3f9e" },
  },
  // PLACEHOLDER PROJECT — a draft, so it never ships publicly. Replace every
  // PLACEHOLDER line with real content, then set `draft: false`.
  {
    slug: "placeholder-project",
    title: "PLACEHOLDER Project",
    tagline: "PLACEHOLDER — one line about what the project is.",
    role: "PLACEHOLDER — what you did, starting with the verb.",
    year: "2026",
    descriptor: "",
    stack: [],
    blocks: [],
    cover: { from: "#2b2b2b", to: "#0b0b0a" },
    coverAlt: { from: "#0b0b0a", to: "#2b2b2b" },
    draft: true,
  },
];
