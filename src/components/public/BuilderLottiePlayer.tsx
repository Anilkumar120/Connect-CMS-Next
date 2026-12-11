"use client";

import { createElement, useEffect, useState, type CSSProperties } from "react";

const LOTTIE_RUNTIME_URL =
  "https://cdn.jsdelivr.net/npm/@lottiefiles/dotlottie-wc@latest/dist/dotlottie-wc.js";

type Props = {
  src: string;
  autoplay?: boolean;
  loop?: boolean;
  speed?: number;
  mode?: "forward" | "reverse" | "bounce";
  style?: CSSProperties;
  label?: string;
};

function safeAnimationUrl(value: string): string {
  const url = value.trim();
  if (!url || /^(javascript|vbscript|data):/i.test(url)) return "";
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? url : "";
  } catch {
    return "";
  }
}

export default function BuilderLottiePlayer({
  src,
  autoplay = true,
  loop = true,
  speed = 1,
  mode = "forward",
  style,
  label = "Lottie animation",
}: Props) {
  const [runtimeFailed, setRuntimeFailed] = useState(false);
  const safeSrc = safeAnimationUrl(src);

  useEffect(() => {
    if (!safeSrc) return;
    if (window.customElements?.get("dotlottie-wc")) return;

    let script = document.querySelector<HTMLScriptElement>(
      'script[data-builder-lottie-runtime="true"]',
    );
    const handleError = () => setRuntimeFailed(true);

    if (!script) {
      script = document.createElement("script");
      script.src = LOTTIE_RUNTIME_URL;
      script.async = true;
      script.dataset.builderLottieRuntime = "true";
      script.addEventListener("error", handleError, { once: true });
      document.head.appendChild(script);
    } else {
      script.addEventListener("error", handleError, { once: true });
    }

    return () => {
      script?.removeEventListener("error", handleError);
    };
  }, [safeSrc]);

  const player = safeSrc && !runtimeFailed
    ? createElement("dotlottie-wc", {
        src: safeSrc,
        autoplay: autoplay ? "" : undefined,
        loop: loop ? "" : undefined,
        speed: Math.max(0.1, Math.min(4, Number(speed) || 1)),
        mode,
        role: "img",
        "aria-label": label,
        style: { display: "block", width: "100%", height: "100%" },
      })
    : null;

  return (
    <div
      style={{
        boxSizing: "border-box",
        width: "100%",
        height: "240px",
        minWidth: 0,
        overflow: "hidden",
        ...style,
      }}
    >
      {player || (
        <div
          role={safeSrc ? "status" : undefined}
          style={{
            display: "grid",
            placeItems: "center",
            width: "100%",
            height: "100%",
            minHeight: 80,
            color: "#64748b",
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            fontSize: 12,
            textAlign: "center",
            padding: 12,
          }}
        >
          {!safeSrc
            ? "Add a valid HTTPS or site-relative .json / .lottie URL"
            : runtimeFailed
              ? "Lottie player could not load. Check the browser network or CDN access."
              : "Loading Lottie player…"}
        </div>
      )}
    </div>
  );
}
