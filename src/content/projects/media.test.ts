import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";

import type { ProjectBlock, ProjectMediaBlock } from "./types";
import { getProjects } from "./index";

const projects = getProjects();
const publicRoot = fileURLToPath(new URL("../../../public", import.meta.url));

/** Every media block in the stream, whatever shape carries it. */
function mediaOf(blocks: ProjectBlock[]): ProjectMediaBlock[] {
  return blocks.flatMap((block) => {
    if (block.kind === "media") return [block.media];
    if (block.kind === "split") return [block.media];
    return [];
  });
}

describe("project stream", () => {
  it("opens with media, so the page shows work before prose", () => {
    for (const project of projects) {
      const first = project.blocks[0];
      expect(first, `${project.slug} has no blocks`).toBeDefined();
      expect(["media", "split"]).toContain(first.kind);
    }
  });

  it("gives every project a media stream of the agreed shape", () => {
    for (const project of projects) {
      const media = mediaOf(project.blocks);
      expect(media.length).toBeGreaterThan(0);

      for (const block of media) {
        if (block.kind === "browser") {
          expect(block.src).toMatch(/^\/work\/[a-z-]+\/[a-z0-9-]+\.webp$/);
          expect(block.alt.length).toBeGreaterThan(0);
        } else if (block.kind === "phones") {
          expect(block.srcs).toHaveLength(3);
          expect(block.alts).toHaveLength(3);
          for (const alt of block.alts) expect(alt.length).toBeGreaterThan(0);
        } else if (block.kind === "video") {
          expect(block.src).toMatch(/\.(webm|mp4)$/);
          expect(block.poster).toMatch(/\.(webp|jpe?g)$/);
        } else {
          throw new Error(`unknown media kind: ${JSON.stringify(block)}`);
        }
      }
    }
  });

  it("keeps band and pinned media out of split columns", () => {
    // A split column is 4fr of the content width. A full-bleed phone band or a
    // pinned film placed there would break out of the column and pin against a
    // grid row, so those two shapes only make sense as top-level blocks.
    for (const project of projects) {
      for (const block of project.blocks) {
        if (block.kind !== "split") continue;

        expect(block.media.kind, `${project.slug} split media`).not.toBe("phones");
        expect(
          block.media.kind === "video" && block.media.pinned,
          `${project.slug} split video is pinned`,
        ).toBe(false);
      }
    }
  });

  it("gives every text beat a heading and a body", () => {
    for (const project of projects) {
      for (const block of project.blocks) {
        if (block.kind !== "text" && block.kind !== "split") continue;

        expect(block.heading.trim().length).toBeGreaterThan(0);
        expect(block.body.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("references only files that exist in public/", () => {
    const paths: string[] = [];
    for (const project of projects) {
      if (project.image) paths.push(project.image);
      if (project.imageHover) paths.push(project.imageHover);
      for (const block of mediaOf(project.blocks)) {
        if (block.kind === "browser") paths.push(block.src);
        if (block.kind === "phones") paths.push(...block.srcs);
        if (block.kind === "video") paths.push(block.src, block.poster);
      }
    }
    for (const p of paths) {
      expect(existsSync(`${publicRoot}${p}`), `missing ${p}`).toBe(true);
    }
  });

  it("uses the hero as the card image and a second capture on hover", () => {
    for (const project of projects) {
      expect(project.image).toMatch(/\/hero\.webp$/);
      expect(project.imageHover).toBeTruthy();
      expect(project.imageHover).not.toBe(project.image);
    }
  });
});
