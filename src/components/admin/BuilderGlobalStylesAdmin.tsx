"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Plus, Save, SwatchBook, Type } from "lucide-react";
import type { BuilderGlobalStyles } from "@/lib/builder/types";
import { DEFAULT_GLOBAL_STYLES } from "@/lib/builder/defaults";
import styles from "./BuilderGlobalStylesAdmin.module.css";

const FONT_SUGGESTIONS = [
  "Arial, sans-serif",
  "Inter, sans-serif",
  "Roboto, sans-serif",
  "Open Sans, sans-serif",
  "Lato, sans-serif",
  "Montserrat, sans-serif",
  "Poppins, sans-serif",
  "Nunito, sans-serif",
  "Georgia, serif",
  "system-ui, sans-serif",
];

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function BuilderGlobalStylesAdmin() {
  const [globalStyles, setGlobalStyles] = useState<BuilderGlobalStyles>(DEFAULT_GLOBAL_STYLES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/admin/builder/global-styles", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "Unable to load Global Styles.");
        if (active && result.globalStyles) setGlobalStyles(result.globalStyles as BuilderGlobalStyles);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load Global Styles.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const primaryColor = globalStyles.colors.find((item) => item.id === "primary")?.value || globalStyles.colors[0]?.value || "#0c2f55";
  const headingFont = globalStyles.fonts.find((item) => item.id === "heading-font")?.family || globalStyles.fonts[0]?.family || "Arial, sans-serif";
  const bodyFont = globalStyles.fonts.find((item) => item.id === "body-font")?.family || globalStyles.fonts[0]?.family || "Arial, sans-serif";
  const colorCount = globalStyles.colors.length;
  const fontCount = globalStyles.fonts.length;

  const updateColor = (id: string, patch: Partial<BuilderGlobalStyles["colors"][number]>) => {
    setGlobalStyles((current) => ({ ...current, colors: current.colors.map((item) => item.id === id ? { ...item, ...patch } : item) }));
    setMessage("");
  };
  const updateFont = (id: string, patch: Partial<BuilderGlobalStyles["fonts"][number]>) => {
    setGlobalStyles((current) => ({ ...current, fonts: current.fonts.map((item) => item.id === id ? { ...item, ...patch } : item) }));
    setMessage("");
  };
  const addColor = () => setGlobalStyles((current) => ({
    ...current,
    colors: [...current.colors, { id: makeId("color"), name: "New Color", value: "#3984e8" }],
  }));
  const addFont = () => setGlobalStyles((current) => ({
    ...current,
    fonts: [...current.fonts, { id: makeId("font"), name: "New Font", family: "Arial, sans-serif", weight: "400", size: "16px", lineHeight: "1.5" }],
  }));

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/builder/global-styles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ globalStyles }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to save Global Styles.");
      setGlobalStyles(result.globalStyles as BuilderGlobalStyles);
      setMessage(result.message || "Global Styles saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save Global Styles.");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    if (!window.confirm("Reset the site Global Colors and Global Fonts to the Connect Builder defaults?")) return;
    setGlobalStyles(structuredClone(DEFAULT_GLOBAL_STYLES));
    setMessage("Defaults loaded. Save to apply them site-wide.");
    setError("");
  };

  if (loading) return <main className={styles.page}><div className={styles.loading}>Loading Design System…</div></main>;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <Link href="/admin/builder" className={styles.back} aria-label="Back to Builder"><ArrowLeft size={17} /></Link>
          <div className={styles.mark}><SwatchBook size={21} /></div>
          <div><h1>Global Design System</h1><p>Shared colors and typography for every Builder document.</p></div>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.secondaryButton} onClick={reset}>Reset defaults</button>
          <button type="button" className={styles.saveButton} onClick={() => void save()} disabled={saving}>
            {saving ? <span className={styles.spinner} /> : <Save size={16} />}{saving ? "Saving…" : "Save Site Styles"}
          </button>
        </div>
      </header>

      {(error || message) ? <div className={error ? styles.error : styles.success} role={error ? "alert" : "status"}>{error || message}</div> : null}

      <div className={styles.stats}>
        <div><span>Global Colors</span><strong>{colorCount}</strong></div>
        <div><span>Global Fonts</span><strong>{fontCount}</strong></div>
        <div><span>Applied to</span><strong>All Builder documents</strong></div>
      </div>

      <div className={styles.columns}>
        <section className={styles.card}>
          <div className={styles.cardHeader}><div><span className={styles.eyebrow}>DESIGN TOKENS</span><h2><SwatchBook size={18} /> Global Colors</h2><p>Reusable site colors. Existing documents resolve these IDs from the site design system.</p></div><button type="button" className={styles.addButton} onClick={addColor}><Plus size={15} /> Add Color</button></div>
          <div className={styles.colorList}>
            {globalStyles.colors.map((color) => (
              <div className={styles.colorRow} key={color.id}>
                <input aria-label={`${color.name} color`} type="color" value={/^#[0-9a-f]{6}$/i.test(color.value) ? color.value : "#3984e8"} onChange={(event) => updateColor(color.id, { value: event.target.value })} />
                <div className={styles.colorFields}>
                  <input aria-label="Color name" value={color.name} onChange={(event) => updateColor(color.id, { name: event.target.value })} />
                  <code>--builder-color-{color.id}</code>
                </div>
                <input className={styles.hex} aria-label="Color hex value" value={color.value} onChange={(event) => updateColor(color.id, { value: event.target.value })} maxLength={9} />
              </div>
            ))}
          </div>
          <p className={styles.note}>Token IDs are kept stable so saved widget styles can continue referencing the same global color.</p>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}><div><span className={styles.eyebrow}>TYPE SYSTEM</span><h2><Type size={18} /> Global Fonts</h2><p>Define reusable font families and weights for headings, body text and UI elements.</p></div><button type="button" className={styles.addButton} onClick={addFont}><Plus size={15} /> Add Font</button></div>
          <datalist id="connect-builder-font-suggestions">{FONT_SUGGESTIONS.map((family) => <option value={family} key={family} />)}</datalist>
          <div className={styles.fontList}>
            {globalStyles.fonts.map((font) => (
              <div className={styles.fontRow} key={font.id}>
                <div className={styles.fontName}><input aria-label="Font token name" value={font.name} onChange={(event) => updateFont(font.id, { name: event.target.value })} /><code>--builder-font-{font.id}</code></div>
                <label>Font Family<input list="connect-builder-font-suggestions" value={font.family} onChange={(event) => updateFont(font.id, { family: event.target.value })} /></label>
                <div className={styles.fontMeta}>
                  <label>Weight<input value={font.weight || "400"} onChange={(event) => updateFont(font.id, { weight: event.target.value })} /></label>
                  <label>Size<input value={font.size || "16px"} onChange={(event) => updateFont(font.id, { size: event.target.value })} /></label>
                  <label>Line Height<input value={font.lineHeight || "1.5"} onChange={(event) => updateFont(font.id, { lineHeight: event.target.value })} /></label>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={`${styles.card} ${styles.previewCard}`}>
          <div className={styles.cardHeader}><div><span className={styles.eyebrow}>LIVE SAMPLE</span><h2>Typography & Color Preview</h2><p>Preview the global tokens before saving.</p></div><Check size={18} /></div>
          <div className={styles.preview} style={{ borderTopColor: primaryColor }}>
            <h2 style={{ fontFamily: headingFont, color: primaryColor }}>Build your website with one design system</h2>
            <p style={{ fontFamily: bodyFont }}>This sample reflects the shared font and color values. Save the system to apply these tokens across page, post, header, footer and template builders.</p>
            <button type="button" style={{ background: primaryColor }}>Primary Button</button>
          </div>
        </section>
      </div>
    </main>
  );
}
