"use client";

import { useEffect, useState } from "react";
import styles from "./BuilderBackgroundSlideshow.module.css";
import { useBuilderViewportDevice } from "./useBuilderViewportDevice";

type Slide = {
  id: string;
  url: string;
  alt?: string;
};

function safeImageUrl(value: string): string {
  const url = value.trim();
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) {
    return url;
  }
  try {
    return ["https:", "http:"].includes(new URL(url).protocol) ? url : "";
  } catch {
    return "";
  }
}

export default function BuilderBackgroundSlideshow({
  slides,
  duration = 5000,
  transitionDuration = 600,
  device = "desktop",
}: {
  slides: Slide[];
  duration?: number;
  transitionDuration?: number;
  device?: "desktop" | "tablet" | "mobile";
}) {
  const validSlides = slides
    .map((slide) => ({ ...slide, url: safeImageUrl(slide.url) }))
    .filter((slide) => slide.url);
  const slidesKey = validSlides.map((slide) => slide.url).join("\n");
  const [activeIndex, setActiveIndex] = useState(0);
  const isCurrentDevice = useBuilderViewportDevice(device);

  useEffect(() => {
    if (!isCurrentDevice || validSlides.length < 2) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => ((current % validSlides.length) + 1) % validSlides.length);
    }, Math.max(1000, duration));

    return () => window.clearInterval(timer);
  }, [isCurrentDevice, slidesKey, duration, validSlides.length]);

  if (!isCurrentDevice || !validSlides.length) return null;

  return (
    <div className={styles.root} data-device={device} aria-hidden="true">
      {validSlides.map((slide, index) => (
        <span
          key={slide.id || `${slide.url}-${index}`}
          className={styles.slide}
          style={{
            backgroundImage: `url(${JSON.stringify(slide.url)})`,
            opacity: index === activeIndex % validSlides.length ? 1 : 0,
            transitionDuration: `${Math.max(0, transitionDuration)}ms`,
          }}
        />
      ))}
    </div>
  );
}
