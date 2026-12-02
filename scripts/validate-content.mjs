/**
 * Build-time content validation.
 *
 * Fails the build with a clear message when:
 *  - a post references a projectSlug that does not exist,
 *  - a slug is duplicated (posts or projects),
 *  - a required field is empty on a non-draft post or project.
 *
 * Runs from the `prebuild` script, after the blog metadata is generated.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const blogDir = path.join(root, "src/content/blog");
const projectsFile = path.join(root, "src/content/projects/projects.ts");

const str = (value) => (value == null ? "" : String(value));

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!pair) continue;
    let value = pair[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (value === "true") data[pair[1]] = true;
    else if (value === "false") data[pair[1]] = false;
    else if (value.startsWith("[") && value.endsWith("]")) {
      data[pair[1]] = value
        .slice(1, -1)
        .split(",")
        .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ""))
        .filter(Boolean);
    } else data[pair[1]] = value;
  }
  return data;
}

// --- Posts (frontmatter is the source of truth) -----------------------------
const posts = readdirSync(blogDir)
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => {
    const data = parseFrontmatter(readFileSync(path.join(blogDir, file), "utf8"));
    return {
      file,
      slug: str(data.slug ?? file.replace(/\.mdx$/, "")),
      title: str(data.title),
      date: str(data.date),
      summary: str(data.summary),
      projectSlug: data.projectSlug ? str(data.projectSlug) : undefined,
      draft: data.draft === true,
    };
  });

// --- Projects (read the typed data file) ------------------------------------
const source = readFileSync(projectsFile, "utf8");
const projects = source
  .split(/slug:\s*"/)
  .slice(1)
  .map((segment) => {
    const slug = segment.slice(0, segment.indexOf('"'));
    const field = (name) => {
      const found = segment.match(new RegExp(`${name}:\\s*"([^"]*)"`));
      return found ? found[1] : "";
    };
    return {
      slug,
      title: field("title"),
      tagline: field("tagline"),
      role: field("role"),
      year: field("year"),
      draft: /draft:\s*true/.test(segment),
    };
  });

// --- Checks -----------------------------------------------------------------
const errors = [];

for (const [label, list] of [
  ["post", posts],
  ["project", projects],
]) {
  const seen = new Map();
  for (const item of list) {
    const where = item.file ?? "projects.ts";
    if (seen.has(item.slug)) {
      errors.push(
        `Duplicate ${label} slug "${item.slug}" (${seen.get(item.slug)} and ${where})`,
      );
    } else {
      seen.set(item.slug, where);
    }
  }
}

const projectSlugs = new Set(projects.map((project) => project.slug));
for (const post of posts) {
  if (post.projectSlug && !projectSlugs.has(post.projectSlug)) {
    errors.push(
      `Post "${post.slug}" (${post.file}) references missing projectSlug "${post.projectSlug}"`,
    );
  }
}

for (const post of posts) {
  if (post.draft) continue;
  for (const field of ["slug", "title", "date", "summary"]) {
    if (!post[field]) {
      errors.push(
        `Post "${post.slug}" (${post.file}) has an empty required field "${field}"`,
      );
    }
  }
}

for (const project of projects) {
  if (project.draft) continue;
  for (const field of ["slug", "title", "tagline", "role", "year"]) {
    if (!project[field]) {
      errors.push(`Project "${project.slug}" has an empty required field "${field}"`);
    }
  }
}

if (errors.length > 0) {
  console.error("\nContent validation failed:\n");
  for (const error of errors) console.error(`  - ${error}`);
  console.error("");
  process.exit(1);
}

console.log(
  `Content OK: ${posts.length} posts, ${projects.length} projects validated.`,
);