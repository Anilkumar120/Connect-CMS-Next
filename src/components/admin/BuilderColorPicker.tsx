"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Plus, RotateCcw, X } from "lucide-react";
import styles from "./BuilderColorPicker.module.css";

type ColorParts = { red: number; green: number; blue: number; alpha: number };
type ColorFormat = "HEXA" | "RGBA" | "HSLA";
type Props = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const toHex = (value: number) => Math.round(value).toString(16).padStart(2, "0").toUpperCase();

function hslToRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const h = ((hue % 360) + 360) % 360;
  const s = clamp(saturation, 0, 100) / 100;
  const l = clamp(lightness, 0, 100) / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - chroma / 2;
  let rgb: [number, number, number];
  if (h < 60) rgb = [chroma, x, 0];
  else if (h < 120) rgb = [x, chroma, 0];
  else if (h < 180) rgb = [0, chroma, x];
  else if (h < 240) rgb = [0, x, chroma];
  else if (h < 300) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];
  return rgb.map((part) => Math.round((part + m) * 255)) as [number, number, number];
}

function rgbToHsl({ red, green, blue }: ColorParts) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;
  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { hue: Math.round(hue), saturation: Math.round(saturation * 100), lightness: Math.round(lightness * 100) };
}

function rgbToHsv({ red, green, blue }: ColorParts) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta !== 0) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { hue, saturation: max === 0 ? 0 : (delta / max) * 100, value: max * 100 };
}

function hsvToRgb(hue: number, saturation: number, value: number): [number, number, number] {
  const h = ((hue % 360) + 360) % 360;
  const s = clamp(saturation, 0, 100) / 100;
  const v = clamp(value, 0, 100) / 100;
  const chroma = v * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - chroma;
  let rgb: [number, number, number];
  if (h < 60) rgb = [chroma, x, 0];
  else if (h < 120) rgb = [x, chroma, 0];
  else if (h < 180) rgb = [0, chroma, x];
  else if (h < 240) rgb = [0, x, chroma];
  else if (h < 300) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];
  return rgb.map((part) => Math.round((part + m) * 255)) as [number, number, number];
}

function parseColor(input: string): ColorParts {
  const raw = String(input || "").trim().toLowerCase();
  if (raw === "transparent") return { red: 0, green: 0, blue: 0, alpha: 0 };
  const shortHex = raw.match(/^#([\da-f]{3}|[\da-f]{4})$/i);
  const longHex = raw.match(/^#([\da-f]{6}|[\da-f]{8})$/i);
  if (shortHex || longHex) {
    let hex = (shortHex?.[1] || longHex?.[1] || "").toUpperCase();
    if (hex.length === 3 || hex.length === 4) hex = hex.split("").map((part) => part + part).join("");
    return {
      red: Number.parseInt(hex.slice(0, 2), 16),
      green: Number.parseInt(hex.slice(2, 4), 16),
      blue: Number.parseInt(hex.slice(4, 6), 16),
      alpha: hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1,
    };
  }
  const rgb = raw.match(/^rgba?\(\s*([\d.]+)%?\s*[, ]\s*([\d.]+)%?\s*[, ]\s*([\d.]+)%?(?:\s*[,/]\s*([\d.]+)%?)?\s*\)$/i);
  if (rgb) {
    const percent = raw.match(/^rgba?\(\s*([\d.]+)%/i) !== null;
    const scale = percent ? 2.55 : 1;
    const alphaRaw = rgb[4] ?? "1";
    const alpha = alphaRaw.endsWith("%") ? Number(alphaRaw.slice(0, -1)) / 100 : Number(alphaRaw);
    return {
      red: clamp(Number(rgb[1]) * scale, 0, 255),
      green: clamp(Number(rgb[2]) * scale, 0, 255),
      blue: clamp(Number(rgb[3]) * scale, 0, 255),
      alpha: clamp(alpha, 0, 1),
    };
  }
  const hsl = raw.match(/^hsla?\(\s*(-?[\d.]+)(?:deg)?\s*[, ]\s*([\d.]+)%\s*[, ]\s*([\d.]+)%(?:\s*[,/]\s*([\d.]+)%?)?\s*\)$/i);
  if (hsl) {
    const alphaRaw = hsl[4] ?? "1";
    const alpha = alphaRaw.endsWith("%") ? Number(alphaRaw.slice(0, -1)) / 100 : Number(alphaRaw);
    const [red, green, blue] = hslToRgb(Number(hsl[1]), Number(hsl[2]), Number(hsl[3]));
    return { red, green, blue, alpha: clamp(alpha, 0, 1) };
  }
  const named: Record<string, [number, number, number]> = {
    black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255],
    yellow: [255, 255, 0], orange: [255, 165, 0], purple: [128, 0, 128], gray: [128, 128, 128], grey: [128, 128, 128],
  };
  const namedColor = named[raw];
  return namedColor ? { red: namedColor[0], green: namedColor[1], blue: namedColor[2], alpha: 1 } : { red: 0, green: 0, blue: 0, alpha: 1 };
}

function toCssColor(color: ColorParts): string {
  const alpha = clamp(color.alpha, 0, 1);
  if (alpha >= 0.9999) return `#${toHex(color.red)}${toHex(color.green)}${toHex(color.blue)}`;
  return `rgba(${Math.round(color.red)}, ${Math.round(color.green)}, ${Math.round(color.blue)}, ${Number(alpha.toFixed(3))})`;
}

function toFormatValue(color: ColorParts, format: ColorFormat): string {
  if (format === "HEXA") {
    const base = `#${toHex(color.red)}${toHex(color.green)}${toHex(color.blue)}`;
    return color.alpha >= 0.9999 ? base : `${base}${toHex(color.alpha * 255)}`;
  }
  if (format === "RGBA") return `rgba(${Math.round(color.red)}, ${Math.round(color.green)}, ${Math.round(color.blue)}, ${Number(color.alpha.toFixed(3))})`;
  const hsl = rgbToHsl(color);
  return `hsla(${hsl.hue}, ${hsl.saturation}%, ${hsl.lightness}%, ${Number(color.alpha.toFixed(3))})`;
}

function parseInput(value: string, format: ColorFormat): ColorParts | null {
  const raw = value.trim();
  if (format === "HEXA" && !/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(raw) && raw.toLowerCase() !== "transparent") return null;
  if (format === "RGBA" && !/^rgba?\(/i.test(raw)) return null;
  if (format === "HSLA" && !/^hsla?\(/i.test(raw)) return null;
  return parseColor(raw);
}

export default function BuilderColorPicker({ value, onChange, label = "Choose color", disabled = false }: Props) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const colorAtOpenRef = useRef(value);
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ColorFormat>("HEXA");
  const [draftState, setDraftState] = useState({ key: "", value: "" });
  const draftKey = `${format}:${value}`;
  const [hue, setHue] = useState(() => rgbToHsv(parseColor(value)).hue);
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const [position, setPosition] = useState({ top: 0, left: 8 });
  const color = parseColor(value);
  const hsv = rgbToHsv(color);
  const currentHue = hsv.saturation < 2 ? hue : hsv.hue;
  const displayValue = toFormatValue(color, format);
  const draft = draftState.key === draftKey ? draftState.value : displayValue;
  const alphaBackground = `linear-gradient(to right, rgba(${color.red}, ${color.green}, ${color.blue}, 0), rgba(${color.red}, ${color.green}, ${color.blue}, 1))`;
  const hueColor = `hsl(${currentHue}, 100%, 50%)`;

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(292, window.innerWidth - 16);
      const height = Math.min(410, window.innerHeight - 16);
      const left = clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8));
      const below = rect.bottom + 8;
      const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, rect.top - height - 8);
      setPosition({ top, left });
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!anchorRef.current?.contains(target) && !popupRef.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const remember = (nextColor: string) => {
    setRecentColors((current) => [nextColor, ...current.filter((item) => item !== nextColor)].slice(0, 8));
  };
  const commitColor = (next: ColorParts) => {
    const cssColor = toCssColor(next);
    onChange(cssColor);
    setDraftState({ key: `${format}:${cssColor}`, value: toFormatValue(next, format) });
    return cssColor;
  };
  const changeHue = (nextHue: number) => {
    setHue(nextHue);
    const nextRgb = hsvToRgb(nextHue, hsv.saturation || 100, hsv.value);
    commitColor({ red: nextRgb[0], green: nextRgb[1], blue: nextRgb[2], alpha: color.alpha });
  };
  const updatePlane = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = planeRef.current?.getBoundingClientRect();
    if (!rect) return;
    const saturation = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
    const brightness = clamp(100 - ((event.clientY - rect.top) / rect.height) * 100, 0, 100);
    const [red, green, blue] = hsvToRgb(currentHue, saturation, brightness);
    commitColor({ red, green, blue, alpha: color.alpha });
  };
  const handlePlaneDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    updatePlane(event);
  };
  const handleDraftCommit = () => {
    const parsed = parseInput(draft, format);
    if (parsed) {
      commitColor(parsed);
      remember(toCssColor(parsed));
    } else {
      setDraftState({ key: draftKey, value: displayValue });
    }
  };
  const setAlpha = (alpha: number) => commitColor({ ...color, alpha: clamp(alpha, 0, 1) });
  const selectRecent = (recent: string) => {
    const parsed = parseColor(recent);
    commitColor(parsed);
  };

  const popup = open && typeof document !== "undefined" ? createPortal(
    <div
      ref={popupRef}
      className={styles.popup}
      role="dialog"
      aria-label={`${label} color picker`}
      style={{ top: position.top, left: position.left }}
      onPointerUp={() => remember(toCssColor(color))}
    >
      <div className={styles.header}>
        <strong>Color Picker</strong>
        <div className={styles.headerActions}>
          <button type="button" title="Restore color from when picker opened" aria-label="Reset color" onClick={() => commitColor(parseColor(colorAtOpenRef.current))}><RotateCcw size={15} /></button>
          <button type="button" title="Add color to recent colors" aria-label="Save color" onClick={() => remember(toCssColor(color))}><Plus size={16} /></button>
          <button type="button" title="Close color picker" aria-label="Close color picker" onClick={() => setOpen(false)}><X size={16} /></button>
        </div>
      </div>
      <div className={styles.saturationPlane}
        ref={planeRef}
        style={{ backgroundColor: hueColor, backgroundImage: "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)" }}
        onPointerDown={handlePlaneDown}
        onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) updatePlane(event); }}
      >
        <span className={styles.planeMarker} style={{ left: `${hsv.saturation}%`, top: `${100 - hsv.value}%` }} />
      </div>
      <div className={styles.sliderRow}>
        <span className={styles.sliderLabel}>Hue</span>
        <input aria-label="Hue" className={styles.hueSlider} type="range" min="0" max="360" value={currentHue} onChange={(event) => changeHue(Number(event.target.value))} />
      </div>
      <div className={styles.sliderRow}>
        <span className={styles.sliderLabel}>Opacity</span>
        <div className={styles.alphaTrack} style={{ backgroundImage: `${alphaBackground}, repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%)`, backgroundSize: "100% 100%, 10px 10px", backgroundPosition: "0 0, 0 0" }}>
          <input aria-label="Color opacity" type="range" min="0" max="100" value={Math.round(color.alpha * 100)} onChange={(event) => setAlpha(Number(event.target.value) / 100)} />
        </div>
        <span className={styles.alphaValue}>{Math.round(color.alpha * 100)}%</span>
      </div>
      <div className={styles.formatRow}>
        {(["HEXA", "RGBA", "HSLA"] as const).map((item) => (
          <button key={item} type="button" className={format === item ? styles.activeFormat : ""} aria-pressed={format === item} onClick={() => setFormat(item)}>{item}</button>
        ))}
      </div>
      <div className={styles.valueRow}>
        <input aria-label={`${label} ${format} value`} value={draft} onChange={(event) => setDraftState({ key: draftKey, value: event.target.value })} onBlur={handleDraftCommit} onKeyDown={(event) => { if (event.key === "Enter") { handleDraftCommit(); event.currentTarget.blur(); } }} />
        <span className={styles.previewSwatch} style={{ backgroundColor: "#fff", backgroundImage: `linear-gradient(${toCssColor(color)}, ${toCssColor(color)}), repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%)`, backgroundSize: "100% 100%, 10px 10px", backgroundPosition: "0 0, 0 0" }} aria-label="Selected color preview" />
      </div>
      <div className={styles.recentHeader}>Recent colors</div>
      <div className={styles.swatches}>
        {recentColors.length ? recentColors.map((recent) => (
          <button key={recent} type="button" title={recent} aria-label={`Use ${recent}`} onClick={() => selectRecent(recent)} style={{ backgroundColor: recent }} />
        )) : <span className={styles.emptyRecent}>Colors you use will appear here.</span>}
      </div>
    </div>,
    document.body,
  ) : null;

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className={styles.trigger}
        disabled={disabled}
        aria-label={`${label} color: ${value || "transparent"}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }
          const rect = anchorRef.current?.getBoundingClientRect();
          if (rect) {
            colorAtOpenRef.current = value;
            const width = Math.min(292, window.innerWidth - 16);
            const height = Math.min(410, window.innerHeight - 16);
            const left = clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8));
            const below = rect.bottom + 8;
            const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, rect.top - height - 8);
            setPosition({ top, left });
          }
          setOpen(true);
        }}
      >
        <span className={styles.triggerSwatch} style={{ backgroundColor: "#fff", backgroundImage: `linear-gradient(${toCssColor(color)}, ${toCssColor(color)}), repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%)`, backgroundSize: "100% 100%, 10px 10px", backgroundPosition: "0 0, 0 0" }} />
        <span className={styles.triggerValue}>{value || "Select color"}</span>
        <span className={styles.triggerChevron}>▾</span>
      </button>
      {popup}
    </>
  );
}
