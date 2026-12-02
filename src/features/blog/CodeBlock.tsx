"use client";

import { useState } from "react";

/**
 * A fenced code block: a darker surface, a copy button, and a small,
 * dependency-free highlighter (comments, strings, numbers, keywords). The
 * palette stays inside the site's tokens — lime strings, warm numbers, bone
 * keywords, muted comments.
 */
const KEYWORDS =
  "const|let|var|function|return|if|else|for|while|import|from|export|default|class|new|await|async|def|end|do|then|in|not|and|or|True|False|None|print|type|interface|extends|implements|public|private|readonly";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function highlight(code: string): string {
  const src = escapeHtml(code);
  const pattern = new RegExp(
    `(${
      "\\/\\/[^\\n]*|#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/"
    })|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(${KEYWORDS})\\b`,
    "g",
  );

  let out = "";
  let last = 0;
  for (const match of src.matchAll(pattern)) {
    out += src.slice(last, match.index);
    if (match[1]) out += `<span class="tok-com">${match[1]}</span>`;
    else if (match[2]) out += `<span class="tok-str">${match[2]}</span>`;
    else if (match[3]) out += `<span class="tok-num">${match[3]}</span>`;
    else if (match[4]) out += `<span class="tok-kw">${match[4]}</span>`;
    last = (match.index ?? 0) + match[0].length;
  }
  out += src.slice(last);
  return out;
}

export default function CodeBlock({
  code,
  lang,
}: {
  code: string;
  lang?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: the code stays selectable.
    }
  };

  return (
    <div className="group/code relative my-8 overflow-hidden rounded-[var(--radius-media)] border border-[var(--line-hairline)] bg-black/50">
      <div className="flex items-center justify-between border-b border-[var(--line-hairline)] px-4 py-2">
        <span className="font-label text-t-12 uppercase tracking-[var(--track-compact)] text-warm">
          {lang ?? "code"}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-8 items-center rounded-full border border-[var(--line-hairline)] px-3 font-label text-t-12 uppercase tracking-[var(--track-compact)] text-warm transition-colors duration-200 hover:text-lime"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-t-14 leading-[1.7]">
        <code dangerouslySetInnerHTML={{ __html: highlight(code) }} />
      </pre>
      <style>{`
        .tok-com { color: var(--color-fg-subtle, #8a8580); font-style: italic; }
        .tok-str { color: var(--color-lime, #b7f04a); }
        .tok-num { color: var(--color-warm, #d9c9a3); }
        .tok-kw  { color: var(--color-bone, #f5f1e8); font-weight: 600; }
      `}</style>
    </div>
  );
}