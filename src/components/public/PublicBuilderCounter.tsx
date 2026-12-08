"use client";

import { createElement, useEffect, useRef, useState, type CSSProperties } from "react";
import { formatBuilderCounterNumber } from "@/lib/builder/widgets";

type PublicBuilderCounterProps = {
  start: number;
  end: number;
  duration: number;
  prefix: string;
  suffix: string;
  title: string;
  titleTag: string;
  thousandSeparator: boolean;
  thousandSeparatorChar: string;
  numberColor: string;
  titleColor: string;
  numberFontSize: string;
  titleFontSize: string;
  numberFontWeight: string;
  titleFontWeight: string;
  style: CSSProperties;
};

const TITLE_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"] as const;

export default function PublicBuilderCounter({
  start,
  end,
  duration,
  prefix,
  suffix,
  title,
  titleTag,
  thousandSeparator,
  thousandSeparatorChar,
  numberColor,
  titleColor,
  numberFontSize,
  titleFontSize,
  numberFontWeight,
  titleFontWeight,
  style,
}: PublicBuilderCounterProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(start);
  const safeTitleTag = TITLE_TAGS.find((tag) => tag === titleTag) || "div";

  useEffect(() => {
    let frame = 0;
    let startedAt: number | undefined;
    let observer: IntersectionObserver | undefined;
    const safeDuration = Math.max(100, Number.isFinite(duration) ? duration : 2000);

    const animate = (timestamp: number) => {
      if (startedAt === undefined) startedAt = timestamp;
      const progress = Math.min((timestamp - startedAt) / safeDuration, 1);
      setValue(start + (end - start) * progress);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };

    const begin = () => {
      setValue(start);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setValue(end);
      } else {
        frame = requestAnimationFrame(animate);
      }
    };

    if (rootRef.current && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          observer?.disconnect();
          begin();
        }
      });
      observer.observe(rootRef.current);
    } else {
      begin();
    }

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [duration, end, start]);

  return (
    <div ref={rootRef} style={style}>
      <strong style={{ display: "block", fontSize: numberFontSize || "28px", fontWeight: numberFontWeight || undefined, color: numberColor || undefined }}>
        {prefix}
        {formatBuilderCounterNumber(value, thousandSeparator, thousandSeparatorChar)}
        {suffix}
      </strong>
      {title
        ? createElement(
            safeTitleTag,
            {
              style: {
                fontSize: titleFontSize || undefined,
                fontWeight: titleFontWeight || undefined,
                color: titleColor || undefined,
              },
            },
            title,
          )
        : null}
    </div>
  );
}
