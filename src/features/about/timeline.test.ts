import { describe, expect, it } from "vitest";

import type { TimelineEntry } from "@/content/about";
import { aboutData } from "@/content/about";

import { resolveTimeline } from "./timeline";

describe("resolveTimeline", () => {
  it("maps a work entry and leaves it unlinked", () => {
    const entries: TimelineEntry[] = [
      {
        kind: "work",
        period: "2024 — Present",
        role: "Frontend Developer",
        company: "Studio X",
        summary: "Built the marketing site.",
      },
    ];

    expect(resolveTimeline(entries)).toEqual([
      {
        kind: "work",
        period: "2024 — Present",
        title: "Frontend Developer",
        org: "Studio X",
        summary: "Built the marketing site.",
      },
    ]);
  });

  it("reads a project's title, year, role, tagline and capture", () => {
    expect(resolveTimeline([{ kind: "project", slug: "anom-creative" }])).toEqual([
      {
        kind: "project",
        period: "2026",
        title: "Anom Creative",
        org: "Development",
        summary: "Brand systems that think, move and evolve.",
        href: "/work/anom-creative",
        image: "/work/anom-creative/hero.webp",
        imageAlt: "Anom Creative — homepage",
      },
    ]);
  });

  it("leaves a work entry without an image", () => {
    const [item] = resolveTimeline([
      {
        kind: "work",
        period: "2024",
        role: "Developer",
        company: "Studio X",
        summary: "Shipped the site.",
      },
    ]);

    expect(item.image).toBeUndefined();
    expect(item.imageAlt).toBeUndefined();
  });

  it("lets the entry override the project tagline", () => {
    const [item] = resolveTimeline([
      { kind: "project", slug: "anom-creative", summary: "Two weeks, motion-first." },
    ]);

    expect(item.summary).toBe("Two weeks, motion-first.");
  });

  it("drops an unknown slug and keeps the order of the rest", () => {
    const items = resolveTimeline([
      { kind: "project", slug: "not-a-project" },
      {
        kind: "work",
        period: "2024",
        role: "Developer",
        company: "Studio X",
        summary: "Shipped the site.",
      },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("Developer");
  });

  it("resolves every seeded timeline entry", () => {
    expect(resolveTimeline(aboutData.timeline)).toHaveLength(
      aboutData.timeline.length,
    );
  });
});
