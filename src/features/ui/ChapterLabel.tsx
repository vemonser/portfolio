"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

import { bindToRevealClock } from "@/features/motion/bind-to-reveal-clock";
import { REVEAL_MS } from "@/features/motion/reveal-progress";

import TextReveal from "./TextReveal";
import { formatNumber } from "./editorial";

type Props = {
  /** Zero-based chapter position, rendered one-based. Omit on a repeat. */
  index?: number;
  children: ReactNode;
};

const easeOutExpo = gsap.parseEase("expo.out");
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * The chapter opener: the number and its rule rise with the same clock as the
 * label, so `02` is part of the entrance instead of a static label. The
 * number is decorative — the label alone carries meaning — but it is the
 * page's rhythm device, so it moves with the curtain edge.
 */
export default function ChapterLabel({ index, children }: Props) {
  const indexRef = useRef<HTMLSpanElement>(null);
  const ruleRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (typeof index !== "number") return;
    const number = indexRef.current;
    const rule = ruleRef.current;
    if (!number || !rule) return;

    const setY = gsap.quickSetter(number, "yPercent");
    const setOpacity = gsap.quickSetter(number, "opacity");
    const setScaleX = gsap.quickSetter(rule, "scaleX");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setY(0);
      setOpacity(1);
      setScaleX(1);
      number.dataset.revealed = "true";
      return;
    }

    const apply = (progress: number) => {
      const ms = progress * REVEAL_MS;
      const numberProgress = clamp01(ms / 420);
      const ruleProgress = clamp01(ms / 520);
      setY((1 - easeOutExpo(numberProgress)) * 110);
      setOpacity(numberProgress);
      setScaleX(easeOutExpo(ruleProgress));
      if (numberProgress >= 1 && ruleProgress >= 1) {
        number.dataset.revealed = "true";
      }
    };

    // No IntersectionObserver: the chapter is revealed by the curtain clock
    // itself, so start immediately like the previous subscription did.
    const cleanup = bindToRevealClock(apply, { element: rule, isInView: true });
    return () => {
      cleanup();
      gsap.killTweensOf([number, rule]);
    };
  }, [index]);

  return (
    <p className="chapter-label">
      {typeof index === "number" ? (
        <>
          <span
            ref={indexRef}
            className="chapter-label__index"
            aria-hidden="true"
          >
            {formatNumber(index + 1, { pad: 2 })}
          </span>
          <span
            ref={ruleRef}
            className="chapter-label__rule"
            aria-hidden="true"
          />
        </>
      ) : null}
      <TextReveal as="span" split="words" delay={80}>
        {children}
      </TextReveal>
    </p>
  );
}