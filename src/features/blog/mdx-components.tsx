"use client";

import type { ReactNode } from "react";
import { MDXProvider } from "@mdx-js/react";

import CodeBlock from "./CodeBlock";

/**
 * MDX components for the blog. The content keeps its semantics; this only
 * styles what MDX emits and swaps fenced code blocks for the copyable,
 * highlighted CodeBlock. Images become captioned figures.
 */
const mdxComponents = {
  h2: (props: { children?: ReactNode }) => (
    <h2
      {...props}
      className="mb-4 mt-12 font-display text-display-3 font-semibold uppercase text-bone"
    />
  ),
  h3: (props: { children?: ReactNode }) => (
    <h3
      {...props}
      className="mb-3 mt-10 font-display text-statement font-semibold uppercase text-bone"
    />
  ),
  p: (props: { children?: ReactNode }) => (
    <p {...props} className="mb-6 text-body leading-[1.8] text-fg" />
  ),
  ul: (props: { children?: ReactNode }) => (
    <ul
      {...props}
      className="mb-6 list-disc space-y-2 ps-6 text-body leading-[1.8] text-fg marker:text-lime"
    />
  ),
  ol: (props: { children?: ReactNode }) => (
    <ol
      {...props}
      className="mb-6 list-decimal space-y-2 ps-6 text-body leading-[1.8] text-fg marker:text-lime"
    />
  ),
  li: (props: { children?: ReactNode }) => (
    <li {...props} className="ps-1" />
  ),
  a: (props: { href?: string; children?: ReactNode }) => {
    const external = props.href?.startsWith("http");
    return (
      <a
        {...props}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className="link-line text-lime underline-offset-4 hover:underline"
      >
        {props.children}
      </a>
    );
  },
  blockquote: (props: { children?: ReactNode }) => (
    <blockquote
      {...props}
      className="my-8 border-s-2 border-lime ps-6 text-lede italic leading-[1.7] text-warm"
    />
  ),
  code: (props: { children?: ReactNode }) => (
    <code
      {...props}
      className="rounded bg-bone/10 px-1.5 py-0.5 font-mono text-t-14 text-lime"
    />
  ),
  pre: ({ children }: { children?: ReactNode }) => {
    const child = children as
      | { props?: { children?: unknown; className?: string } }
      | undefined;
    const code = String(child?.props?.children ?? "").replace(/\n$/, "");
    const lang = /language-([\w-]+)/.exec(child?.props?.className ?? "")?.[1];
    return <CodeBlock code={code} lang={lang} />;
  },
  img: ({ src, alt }: { src?: string; alt?: string }) => (
    <figure className="my-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt ?? ""} className="w-full rounded-[var(--radius-media)] border border-[var(--line-hairline)]" />
      {alt ? (
        <figcaption className="mt-2 text-small leading-[1.6] text-warm">
          {alt}
        </figcaption>
      ) : null}
    </figure>
  ),
};

export default mdxComponents;

/** Client wrapper so the server post page can provide MDX components. */
export function MdxProvider({ children }: { children: ReactNode }) {
  return <MDXProvider components={mdxComponents}>{children}</MDXProvider>;
}