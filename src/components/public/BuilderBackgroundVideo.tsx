"use client";

import styles from "./BuilderBackgroundVideo.module.css";
import { useBuilderViewportDevice } from "./useBuilderViewportDevice";

function safeVideoUrl(value: string): string {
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

export default function BuilderBackgroundVideo({
  url,
  start,
  end,
  loop = true,
  muted = true,
  device = "desktop",
}: {
  url: string;
  start?: number;
  end?: number;
  loop?: boolean;
  muted?: boolean;
  device?: "desktop" | "tablet" | "mobile";
}) {
  const source = safeVideoUrl(url);
  const isCurrentDevice = useBuilderViewportDevice(device);
  if (!source || !isCurrentDevice) return null;

  const videoUrl = start || end
    ? `${source.split("#", 1)[0]}#t=${Math.max(0, start || 0)}${end ? `,${Math.max(start || 0, end)}` : ""}`
    : source;

  return (
    <video
      className={styles.root}
      data-device={device}
      aria-hidden="true"
      autoPlay
      loop={loop}
      muted={muted}
      playsInline
      preload="metadata"
      tabIndex={-1}
    >
      <source src={videoUrl} />
    </video>
  );
}
