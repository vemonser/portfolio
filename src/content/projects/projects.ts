import type { Project } from "./types";

/**
 * Real client work. Each entry links to the live site and uses a capture of it
 * as its media; the description is the site's own published copy, not an
 * invented case study. Sections can grow as the owner writes them.
 */
export const projects: Project[] = [
  {
    slug: "anom-creative",
    title: "Anom Creative",
    tagline: "Brand systems that think, move and evolve.",
    role: "Development",
    year: "2026",
    stack: ["Next.js", "Tailwind", "GSAP", "Lenis", "SSG"],
    url: "https://anomcreative.com/",
    image: "/work/anom-creative/hero.webp",
    imageHover: "/work/anom-creative/mid-1.webp",
    media: [
      {
        kind: "browser",
        src: "/work/anom-creative/hero.webp",
        alt: "Anom Creative — homepage, desktop",
      },
      {
        kind: "video",
        // Page-only screen recording with section dwells. The site's own
        // browser chrome wraps it; the Mac chrome is not baked in.
        src: "/work/anom-creative/scroll.mp4",
        poster: "/work/anom-creative/scroll-poster.webp",
        width: 1600,
        height: 948,
        pinned: true,
      },
      {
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
      },
      {
        kind: "browser",
        src: "/work/anom-creative/mid-1.webp",
        alt: "Anom Creative — mid-page section, desktop",
      },
      {
        kind: "browser",
        src: "/work/anom-creative/mid-2.webp",
        alt: "Anom Creative — end of page, desktop",
      },
    ],
    cover: { from: "#7a2a12", to: "#0b0b0a" },
    coverAlt: { from: "#0b0b0a", to: "#7a2a12" },
    sections: [
      {
        heading: "Overview",
        body: "A multidisciplinary creative studio and strategic branding partner in Cairo — brand strategy, identity systems, motion and digital. Rooted in Cairo, built for the world.",
      },
    ],
  },
  {
    slug: "fambam",
    title: "FamBam",
    tagline: "We build bold brands for disruptive companies.",
    role: "Development",
    year: "2026",
    stack: ["Next.js", "Payload CMS", "Tailwind", "GSAP", "Lenis", "SSG / SSR"],
    url: "https://fambam-chi.vercel.app/",
    image: "/work/fambam/hero.webp",
    imageHover: "/work/fambam/mid-1.webp",
    media: [
      {
        kind: "browser",
        src: "/work/fambam/hero.webp",
        alt: "FamBam — homepage, desktop",
      },
      {
        kind: "video",
        src: "/work/fambam/scroll.webm",
        poster: "/work/fambam/mid-1.webp",
      },
      {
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
      {
        kind: "browser",
        src: "/work/fambam/mid-1.webp",
        alt: "FamBam — mid-page section, desktop",
      },
      {
        kind: "browser",
        src: "/work/fambam/mid-2.webp",
        alt: "FamBam — end of page, desktop",
      },
    ],
    cover: { from: "#ff5a1f", to: "#f5f1e8" },
    coverAlt: { from: "#f5f1e8", to: "#ff5a1f" },
    sections: [
      {
        heading: "Overview",
        body: "Brand strategy, identity and activation for ambitious companies across Egypt, Saudi Arabia and the UAE. A studio specialised in strategy, identity and brand culture.",
      },
    ],
  },
  {
    slug: "advrt",
    title: "Advrt",
    tagline: "Where innovation meets impact in advertising.",
    role: "Development",
    year: "2026",
    stack: ["Next.js", "Payload CMS", "Tailwind", "GSAP", "Lenis", "SSG / SSR"],
    url: "https://advrt.vercel.app/",
    image: "/work/advrt/hero.webp",
    imageHover: "/work/advrt/mid-1.webp",
    media: [
      {
        kind: "browser",
        src: "/work/advrt/hero.webp",
        alt: "Advrt — homepage, desktop",
      },
      {
        kind: "video",
        src: "/work/advrt/scroll.webm",
        poster: "/work/advrt/mid-1.webp",
      },
      {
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
      {
        kind: "browser",
        src: "/work/advrt/mid-1.webp",
        alt: "Advrt — mid-page section, desktop",
      },
      {
        kind: "browser",
        src: "/work/advrt/mid-2.webp",
        alt: "Advrt — end of page, desktop",
      },
    ],
    cover: { from: "#2b2b2b", to: "#0b0b0a" },
    coverAlt: { from: "#0b0b0a", to: "#2b2b2b" },
    sections: [
      {
        heading: "Overview",
        body: "Advertising, branding, signage and fit-out for brands that want to transform. Photography, visual stories and events that leave a lasting impression.",
      },
    ],
  },
  {
    slug: "al-ghaith",
    title: "Al Ghaith",
    tagline: "Saudi leaders in central cooling and air-conditioning.",
    role: "Development",
    year: "2026",
    stack: ["Next.js", "Tailwind", "Framer Motion", "SSG"],
    url: "https://alghaithac.com/",
    image: "/work/al-ghaith/hero.webp",
    imageHover: "/work/al-ghaith/mid-1.webp",
    media: [
      {
        kind: "browser",
        src: "/work/al-ghaith/hero.webp",
        alt: "Al Ghaith — homepage, desktop",
      },
      {
        kind: "video",
        src: "/work/al-ghaith/scroll.webm",
        poster: "/work/al-ghaith/mid-1.webp",
      },
      {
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
      {
        kind: "browser",
        src: "/work/al-ghaith/mid-1.webp",
        alt: "Al Ghaith — mid-page section, desktop",
      },
      {
        kind: "browser",
        src: "/work/al-ghaith/mid-2.webp",
        alt: "Al Ghaith — end of page, desktop",
      },
    ],
    cover: { from: "#1b3f9e", to: "#f5f1e8" },
    coverAlt: { from: "#f5f1e8", to: "#1b3f9e" },
    sections: [
      {
        heading: "Overview",
        body: "A Saudi company working in central cooling, maintenance and operation, with more than twenty years of experience and over five hundred client companies across the Kingdom.",
      },
    ],
  },
];