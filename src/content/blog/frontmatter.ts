/**
 * Minimal frontmatter reader for the blog MDX files.
 *
 * The frontmatter is the single source of truth for a post's metadata; the MDX
 * body is the content. Only the small YAML subset the blog uses is supported:
 * `key: value`, quoted strings, booleans, and `[a, b, c]` arrays.
 */
export type FrontmatterData = Record<
  string,
  string | boolean | number | string[]
>;

export function parseFrontmatter(raw: string): {
  data: FrontmatterData;
  content: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { data: {}, content: raw.trim() };

  const data: FrontmatterData = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!pair) continue;

    const key = pair[1];
    let value = pair[2].trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (value === "true") data[key] = true;
    else if (value === "false") data[key] = false;
    else if (value.startsWith("[") && value.endsWith("]")) {
      data[key] = value
        .slice(1, -1)
        .split(",")
        .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ""))
        .filter(Boolean);
    } else if (/^-?\d+$/.test(value)) data[key] = Number(value);
    else data[key] = value;
  }

  return { data, content: raw.slice(match[0].length).trim() };
}

/** Reading time from the body, rounded to the nearest minute (min 1). */
export function readingMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}