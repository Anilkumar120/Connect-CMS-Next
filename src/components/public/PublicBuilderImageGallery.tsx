"use client";

import { useState, type CSSProperties } from "react";

type ImageItem = {
  url: string;
  alt?: string;
  caption?: string;
};

type Props = {
  images: ImageItem[];
  columns?: number;
  gap?: string;
  imageRatio?: string;
  showCaptions?: boolean;
  lightbox?: boolean;
  linkTo?: "none" | "media" | string;
  style?: CSSProperties;
};

export default function PublicBuilderImageGallery({
  images,
  columns = 3,
  gap = "10px",
  imageRatio = "auto",
  showCaptions = false,
  lightbox = true,
  linkTo = "none",
  style,
}: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeImage = activeIndex === null ? null : images[activeIndex] || null;
  const safeColumns = Math.max(1, Math.min(8, Math.round(columns) || 3));

  const previous = () => setActiveIndex((current) => current === null ? null : (current - 1 + images.length) % images.length);
  const next = () => setActiveIndex((current) => current === null ? null : (current + 1) % images.length);

  return (
    <>
      <div style={{ ...style, display: "grid", gridTemplateColumns: `repeat(${safeColumns}, minmax(0, 1fr))`, gap, minWidth: 0 }}>
        {images.map((image, index) => {
          const media = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={image.alt || ""}
                loading="lazy"
                style={{ display: "block", width: "100%", height: "100%", minHeight: 65, objectFit: "cover" }}
              />
            </>
          );
          return (
            <figure key={`${image.url}-${index}`} style={{ minWidth: 0, margin: 0 }}>
              <div style={{ aspectRatio: imageRatio === "auto" ? undefined : imageRatio, overflow: "hidden", background: "#f1f5f9" }}>
                {linkTo === "media" ? (
                  <a href={image.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${image.alt || `gallery image ${index + 1}`} in a new tab`} style={{ display: "block", width: "100%", height: "100%" }}>{media}</a>
                ) : lightbox ? (
                  <button type="button" onClick={() => setActiveIndex(index)} aria-label={`Open image ${index + 1}`} style={{ display: "block", width: "100%", height: "100%", padding: 0, border: 0, background: "transparent", cursor: "zoom-in" }}>{media}</button>
                ) : media}
              </div>
              {showCaptions && image.caption ? <figcaption style={{ paddingTop: 5, fontSize: 12 }}>{image.caption}</figcaption> : null}
            </figure>
          );
        })}
      </div>

      {activeImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image gallery lightbox"
          onClick={() => setActiveIndex(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setActiveIndex(null);
            if (event.key === "ArrowLeft") previous();
            if (event.key === "ArrowRight") next();
          }}
          tabIndex={-1}
          style={{ position: "fixed", inset: 0, zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, background: "rgb(0 0 0 / 88%)" }}
        >
          <button type="button" aria-label="Close gallery" onClick={() => setActiveIndex(null)} style={{ position: "absolute", top: 16, right: 18, width: 42, height: 42, border: "1px solid rgb(255 255 255 / 45%)", borderRadius: 999, background: "rgb(0 0 0 / 40%)", color: "#fff", fontSize: 28, lineHeight: 1, cursor: "pointer" }}>×</button>
          {images.length > 1 ? <button type="button" aria-label="Previous image" onClick={(event) => { event.stopPropagation(); previous(); }} style={{ position: "absolute", left: 16, top: "50%", width: 44, height: 44, border: "1px solid rgb(255 255 255 / 40%)", borderRadius: 999, background: "rgb(0 0 0 / 35%)", color: "#fff", fontSize: 26, cursor: "pointer" }}>‹</button> : null}
          <figure onClick={(event) => event.stopPropagation()} style={{ maxWidth: "min(1200px, 92vw)", maxHeight: "90vh", margin: 0, textAlign: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={activeImage.url} alt={activeImage.alt || ""} style={{ display: "block", maxWidth: "100%", maxHeight: "82vh", objectFit: "contain", margin: "0 auto" }} />
            {showCaptions && activeImage.caption ? <figcaption style={{ paddingTop: 10, color: "#fff" }}>{activeImage.caption}</figcaption> : null}
            <small style={{ display: "block", marginTop: 8, color: "#d4d4d4" }}>{(activeIndex ?? 0) + 1} / {images.length}</small>
          </figure>
          {images.length > 1 ? <button type="button" aria-label="Next image" onClick={(event) => { event.stopPropagation(); next(); }} style={{ position: "absolute", right: 16, top: "50%", width: 44, height: 44, border: "1px solid rgb(255 255 255 / 40%)", borderRadius: 999, background: "rgb(0 0 0 / 35%)", color: "#fff", fontSize: 26, cursor: "pointer" }}>›</button> : null}
        </div>
      ) : null}
    </>
  );
}
