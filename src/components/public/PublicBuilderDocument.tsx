/* eslint-disable @next/next/no-img-element -- CMS media URLs and intrinsic dimensions are dynamic. */
import { Fragment, useId, type CSSProperties, type ReactNode } from "react";

import sanitizeHtml from "sanitize-html";
import { sanitizeBuilderRichText } from "@/lib/builder/rich-text";
import Link from "next/link";
import type {
  BuilderGlobalStyles,
  BuilderLayout,
  BuilderDynamicSource,
  BuilderNode,
  BuilderStyle,
} from "@/lib/builder/types";
import {
  getBuilderAlertColors,
  getBuilderProgressColor,
} from "@/lib/builder/widgets";
import {
  builderSpacingCss,
  combineBuilderSpacing,
} from "@/lib/builder/spacing";
import { builderBorderToCss, builderBorderToCssDeclarations } from "@/lib/builder/border";
import {
  getResponsiveBuilderPropOverrides,
  resolveBuilderStyleInteraction,
  resolveBuilderProps,
  resolveBuilderStyles,
} from "@/lib/builder/responsive";
import PublicNavigationMenu, {
  type PublicNavigationMenuItem,
} from "./PublicNavigationMenu";
import BuilderBackgroundSlideshow from "./BuilderBackgroundSlideshow";
import BuilderBackgroundVideo from "./BuilderBackgroundVideo";
import PublicBuilderAlert from "./PublicBuilderAlert";
import BuilderDivider from "./BuilderDivider";
import PublicBuilderImageGallery from "./PublicBuilderImageGallery";
import BuilderVideoPlayer from "./BuilderVideoPlayer";
import BuilderLottiePlayer from "./BuilderLottiePlayer";
import BuilderDynamicLink from "./BuilderDynamicLink";
import BannerSlider, { type BannerSliderSlide } from "./BannerSlider";
import { themeIcons } from "./theme-icons";
import PublicShortcodeWidget from "./PublicShortcodeWidget";
import LeadGenerationForm from "@/plugins/connect-lead-generation/components/LeadGenerationForm";
import PublicBuilderPosts from "./PublicBuilderPosts";
import PublicBuilderPostTabs from "./PublicBuilderPostTabs";
import PublicBuilderTabs from "./PublicBuilderTabs";
import PublicSocialIconLink from "./PublicSocialIconLink";
import PublicCountdownWidget from "./PublicCountdownWidget";
import PublicAnimatedHeadline from "./PublicAnimatedHeadline";
import PublicShareButtons from "./PublicShareButtons";
import PublicBuilderLoginForm from "./PublicBuilderLoginForm";
import PublicPostNavigation from "./PublicPostNavigation";
import PublicBuilderCounter from "./PublicBuilderCounter";

type BuilderTextInlineStyle = CSSProperties & {
  "--builder-text-paragraph-spacing"?: string;
  "--builder-text-link-color"?: string;
  "--builder-text-link-hover-color"?: string;
  "--builder-text-link-transition-duration"?: string;
  "--builder-drop-cap-primary-color"?: string;
  "--builder-drop-cap-secondary-color"?: string;
  "--builder-drop-cap-padding"?: string;
  "--builder-drop-cap-space"?: string;
  "--builder-drop-cap-border-radius"?: string;
  "--builder-drop-cap-border-top"?: string;
  "--builder-drop-cap-border-right"?: string;
  "--builder-drop-cap-border-bottom"?: string;
  "--builder-drop-cap-border-left"?: string;
  "--builder-drop-cap-text-shadow"?: string;
  "--builder-drop-cap-font-family"?: string;
  "--builder-drop-cap-font-size"?: string;
  "--builder-drop-cap-font-weight"?: string;
  "--builder-drop-cap-font-style"?: string;
  "--builder-drop-cap-line-height"?: string;
  "--builder-drop-cap-text-transform"?: string;
  "--builder-drop-cap-text-decoration"?: string;
};

const imageUrl = (value: unknown) => safeUrl(value, true);

function isSafeBuilderFontStack(value: string): boolean {
  const family = value.trim();
  if (!family || family.length > 180) return false;
  return /^(?:"[^"\r\n]+"|'[^'\r\n]+'|[\p{L}\d _-]+)(?:\s*,\s*(?:"[^"\r\n]+"|'[^'\r\n]+'|[\p{L}\d _-]+))*$/u.test(family);
}

function getGoogleFontFamily(fontStack: string): string {
  const first = fontStack.split(",")[0]?.trim().replace(/^(["'])(.*)\1$/, "$2") || "";
  return isSafeBuilderFontStack(first) ? first : "";
}

function safeUrl(value: unknown, image = false): string {
  if (typeof value !== "string" || !value.trim() || /^(javascript|vbscript|data):/i.test(value)) {
    return "";
  }

  const url = value.trim();
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) {
    return url;
  }

  try {
    const parsed = new URL(url);
    return (image ? ["https:"] : ["https:", "http:", "mailto:", "tel:"]).includes(
      parsed.protocol
    )
      ? url
      : "";
  } catch {
    return "";
  }
}

function cssLength(value: unknown, fallback: string): string {
  if (typeof value === "number" && Number.isFinite(value)) return `${value}px`;
  if (typeof value === "string" && value.trim()) return value.trim();
  return fallback;
}

function responsive<T>(
  value: T | { desktop?: T; tablet?: T; mobile?: T } | undefined,
  device: "desktop" | "tablet" | "mobile" = "desktop",
): T | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object" || Array.isArray(value)) return value as T;
  const record = value as { desktop?: T; tablet?: T; mobile?: T };
  if (!("desktop" in record || "tablet" in record || "mobile" in record)) {
    return value as T;
  }
  return record[device] ?? record.desktop;
}

function backgroundStyle(
  background: BuilderStyle["background"],
  device: "desktop" | "tablet" | "mobile" = "desktop",
): CSSProperties {
  if (!background) return {};
  const style: CSSProperties = {};
  const isImageBackground = background.type === "image";
  const color = responsive(background.color, device);
  if (color) style.backgroundColor = color;

  const layers: string[] = [];
  if (background.type === "gradient" && background.gradient) {
    const gradient = background.gradient;
    const stops = gradient.stops?.length
      ? gradient.stops.map((stop) => `${stop.color} ${stop.position}%`).join(", ")
      : `${gradient.color1 || "#3984e8"}, ${gradient.color2 || "#0c2f55"}`;
    layers.push(
      gradient.type === "radial"
        ? `radial-gradient(${gradient.position || "center"}, ${stops})`
        : `linear-gradient(${gradient.angle ?? 135}deg, ${stops})`,
    );
  }

  const image = isImageBackground ? imageUrl(background.image) : "";
  const overlayImage = imageUrl(background.overlayImage);
  if (image) layers.push(`url("${image.replace(/["\\]/g, "")}")`);
  if (overlayImage) layers.unshift(`url("${overlayImage.replace(/["\\]/g, "")}")`);

  const overlayOpacity = Math.max(0, Math.min(1, Number(background.overlayOpacity) || 0));
  if (background.overlayColor && overlayOpacity > 0) {
    const overlayColor = `color-mix(in srgb, ${background.overlayColor} ${Math.round(overlayOpacity * 100)}%, transparent)`;
    layers.unshift(`linear-gradient(${overlayColor}, ${overlayColor})`);
  }
  if (layers.length) style.backgroundImage = layers.join(", ");

  if (background.positionX || background.positionY) {
    style.backgroundPosition = `${responsive(background.positionX, device) || "50%"} ${responsive(background.positionY, device) || "50%"}`;
  } else if (background.position || isImageBackground || overlayImage) {
    style.backgroundPosition = background.position || "center center";
  }
  if (background.size || isImageBackground || overlayImage) style.backgroundSize = background.size || "contain";
  if (background.repeat || isImageBackground || overlayImage) {
    style.backgroundRepeat = (background.repeat || "no-repeat") as CSSProperties["backgroundRepeat"];
  }
  if (background.attachment || isImageBackground || overlayImage) {
    style.backgroundAttachment = (background.attachment || "scroll") as CSSProperties["backgroundAttachment"];
  }
  if (background.blendMode) {
    style.backgroundBlendMode = background.blendMode as CSSProperties["backgroundBlendMode"];
  }
  return style;
}

function splitPublicMarginTokens(value: string): string[] {
  const tokens: string[] = [];
  let token = "";
  let depth = 0;
  let quote: "'" | '"' | null = null;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (quote) {
      token += character;
      if (character === quote && value[index - 1] !== "\\") quote = null;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      token += character;
      continue;
    }
    if (character === "(") depth += 1;
    else if (character === ")") depth = Math.max(0, depth - 1);
    if (/\s/.test(character) && depth === 0) {
      if (token) tokens.push(token);
      token = "";
      continue;
    }
    token += character;
  }
  if (token) tokens.push(token);
  return tokens;
}

function applyPublicSocialIconsAlignment(
  style: Record<string, string | number | undefined>,
  props: Record<string, unknown>,
): void {
  const tokens = splitPublicMarginTokens(String(style.margin ?? "0px"));
  const values = tokens.length === 1
    ? [tokens[0], tokens[0], tokens[0], tokens[0]]
    : tokens.length === 2
      ? [tokens[0], tokens[1], tokens[0], tokens[1]]
      : tokens.length === 3
        ? [tokens[0], tokens[1], tokens[2], tokens[1]]
        : [tokens[0] || "0px", tokens[1] || "0px", tokens[2] || "0px", tokens[3] || "0px"];

  let [top, right, bottom, left] = values;
  top = String(style.marginTop ?? top);
  right = String(style.marginRight ?? right);
  bottom = String(style.marginBottom ?? bottom);
  left = String(style.marginLeft ?? left);

  const horizontal = String(props.horizontalAlignment || props.alignment || "inherit");
  const vertical = String(props.verticalAlignment || "inherit");
  if (horizontal === "left") { left = "0px"; right = "auto"; }
  else if (horizontal === "center") { left = "auto"; right = "auto"; }
  else if (horizontal === "right") { left = "auto"; right = "0px"; }

  if (vertical === "top") { top = "0px"; bottom = "auto"; }
  else if (vertical === "center") { top = "auto"; bottom = "auto"; }
  else if (vertical === "bottom") { top = "auto"; bottom = "0px"; }

  // Keep margin as one shorthand so React never receives conflicting margin + side props.
  style.margin = `${top} ${right} ${bottom} ${left}`;
  delete style.marginTop;
  delete style.marginRight;
  delete style.marginBottom;
  delete style.marginLeft;
}

function nodeStyleForDevice(
  node: BuilderNode,
  device: "desktop" | "tablet" | "mobile",
): CSSProperties {
  const style: Record<string, string | number | undefined> = {};
  const s = resolveBuilderStyles(node.styles, device);
  const declaredWidth = responsive(s.width, device);
  const put = (key: string, value: unknown) => {
    if (typeof value === "string" || typeof value === "number") {
      style[key] = value;
    }
  };

  for (const [key, value] of Object.entries({
    width: declaredWidth,
    height: responsive(s.height, device),
    minWidth: responsive(s.minWidth, device),
    maxWidth: responsive(s.maxWidth, device),
    minHeight: responsive(s.minHeight, device),
    maxHeight: responsive(s.maxHeight, device),
    display: responsive(s.display, device),
    flexDirection: responsive(s.direction, device),
    justifyContent: responsive(s.justifyContent, device),
    justifyItems: responsive(s.justifyItems, device),
    justifySelf: responsive(s.justifySelf, device),
    alignItems: responsive(s.alignItems, device),
    alignContent: responsive(s.alignContent, device),
    alignSelf: responsive(s.alignSelf, device),
    flexWrap: responsive(s.flexWrap, device),
    gap: responsive(s.gap, device),
    rowGap: responsive(s.rowGap, device),
    columnGap: responsive(s.columnGap, device),
    flexGrow: responsive(s.flexGrow, device),
    flexShrink: responsive(s.flexShrink, device),
    flexBasis: responsive(s.flexBasis, device),
    order: responsive(s.order, device),
    gridTemplateColumns: responsive(s.gridTemplateColumns, device),
    gridTemplateRows: responsive(s.gridTemplateRows, device),
    gridAutoColumns: responsive(s.gridAutoColumns, device),
    gridAutoRows: responsive(s.gridAutoRows, device),
    gridAutoFlow: responsive(s.gridAutoFlow, device),
    gridColumn: responsive(s.gridColumn, device),
    gridRow: responsive(s.gridRow, device),
    color: responsive(s.color, device),
    mixBlendMode: s.blendMode,
    boxShadow: s.boxShadow,
    opacity: s.opacity,
    zIndex: s.zIndex,
    overflow: s.overflow,
    position: s.position === "default" ? undefined : s.position,
    top: responsive(s.top, device),
    right: responsive(s.right, device),
    bottom: responsive(s.bottom, device),
    left: responsive(s.left, device),
    transition: s.transition,
    transitionDuration: s.transitionDuration,
    transform: s.transform || transformCss(s.transformSettings),
    transformOrigin: s.transformSettings?.origin,
  })) {
    put(key, value);
  }
  if (s.motion?.sticky) {
    put("position", "sticky");
    const stickyOffset = `${s.motion.stickyOffset || 0}px`;
    put(s.motion.stickyPosition === "bottom" ? "bottom" : "top", stickyOffset);
  }
  if (s.motion?.entranceAnimation && s.motion.entranceAnimation !== "none") {
    put("animationName", s.motion.entranceAnimation);
    put("animationDuration", `${s.motion.animationDuration ?? 600}ms`);
    put("animationDelay", `${s.motion.animationDelay ?? 0}ms`);
    put("animationTimingFunction", s.motion.animationEasing || "ease");
    put("animationFillMode", "both");
  }
  if (
    (device === "desktop" && node.advanced?.hideOnDesktop) ||
    (device === "tablet" && node.advanced?.hideOnTablet) ||
    (device === "mobile" && node.advanced?.hideOnMobile)
  ) {
    style.display = "none";
  }

  const widthMode = responsive(node.advanced?.widthMode, device);
  if (widthMode === "inline") put("width", "fit-content");
  if (widthMode === "full") put("width", "100%");
  if (widthMode === "default" && !String(declaredWidth ?? "").trim()) {
    // Default clears an empty width override, but preserves an explicitly saved Layout > Width.
    delete style.width;
  }

  // Preserve older boxed Section/Container widths until a dedicated outer Width is saved.
  if (
    (!widthMode || widthMode === "default") &&
    !String(declaredWidth ?? "").trim() &&
    ["section", "inner-section", "container"].includes(node.type)
  ) {
    const layoutProps = resolveBuilderProps(node.props, device);
    const contentWidth = String(layoutProps.contentWidth || "boxed").trim().toLowerCase();
    const legacyWidth = layoutProps.containerWidth;
    if (
      contentWidth !== "full" &&
      contentWidth !== "100%" &&
      (typeof legacyWidth === "string" || typeof legacyWidth === "number") &&
      String(legacyWidth).trim()
    ) {
      put("width", legacyWidth);
    }
  }
  // BUILDER_CONTENT_WIDTH_DEFAULT_V5

  if (["section", "inner-section", "container", "row", "column", "grid", "sidebar"].includes(node.type)) {
    style.display = responsive(s.display, device) || (node.type === "grid" ? "grid" : "flex");
    style.boxSizing = "border-box";
    style.position = style.position || "relative";
    style.margin = style.margin ?? "0px";
    if (style.display === "flex" && !style.flexDirection) {
      style.flexDirection =
        responsive(s.direction, device) || (node.type === "row" ? "row" : "column");
    }
  }

  put(
    "padding",
    builderSpacingCss(
      combineBuilderSpacing(responsive(s.padding, device), responsive(s.stylePadding, device)),
    ),
  );
  put(
    "margin",
    builderSpacingCss(
      combineBuilderSpacing(responsive(s.margin, device), responsive(s.styleMargin, device)),
    ),
  );
  const horizontalAlign = responsive(s.horizontalAlign, device);
  if (horizontalAlign === "left") {
    put("marginLeft", "0px");
    put("marginRight", "auto");
  } else if (horizontalAlign === "center") {
    put("marginLeft", "auto");
    put("marginRight", "auto");
  } else if (horizontalAlign === "right") {
    put("marginLeft", "auto");
    put("marginRight", "0px");
  }
  if (node.type === "social-icons") {
    applyPublicSocialIconsAlignment(style, resolveBuilderProps(node.props, device));
  }
  if (s.border) Object.assign(style, builderBorderToCss(s.border, device));

  if (s.typography) {
    put("fontFamily", s.typography.fontFamily);
    put("fontSize", responsive(s.typography.fontSize, device));
    put("fontWeight", s.typography.fontWeight);
    put("lineHeight", s.typography.lineHeight);
    put("letterSpacing", s.typography.letterSpacing);
    put("wordSpacing", s.typography.wordSpacing);
    put("fontStyle", s.typography.fontStyle);
    put("textTransform", s.typography.textTransform);
    put("textDecoration", s.typography.textDecoration);
    put("textAlign", responsive(s.typography.textAlign, device));
    put("textShadow", s.typography.textShadow);
    put("WebkitTextStroke", s.typography.textStroke);
  }

  Object.assign(style, backgroundStyle(s.background, device));
  if (s.mask?.enabled) {
    const masks: Record<string, string> = {
      circle: "circle(50% at 50% 50%)",
      ellipse: "ellipse(50% 40% at 50% 50%)",
      rounded: "inset(0 round 20%)",
      triangle: "polygon(50% 0, 0 100%, 100% 100%)",
      "triangle-down": "polygon(0 0, 100% 0, 50% 100%)",
      diamond: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
      pentagon: "polygon(50% 0, 100% 38%, 82% 100%, 18% 100%, 0 38%)",
      hexagon: "polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)",
      heptagon: "polygon(50% 0, 90% 18%, 100% 60%, 75% 100%, 25% 100%, 0 60%, 10% 18%)",
      octagon: "polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%)",
      parallelogram: "polygon(20% 0, 100% 0, 80% 100%, 0 100%)",
      trapezoid: "polygon(20% 0, 80% 0, 100% 100%, 0 100%)",
      cross: "polygon(35% 0, 65% 0, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0 65%, 0 35%, 35% 35%)",
      heart: "polygon(50% 95%, 10% 55%, 0 35%, 5% 15%, 20% 5%, 35% 10%, 50% 25%, 65% 10%, 80% 5%, 95% 15%, 100% 35%, 90% 55%)",
      chevron: "polygon(0 0, 65% 0, 100% 50%, 65% 100%, 0 100%, 35% 50%)",
      arrow: "polygon(0 35%, 60% 35%, 60% 0, 100% 50%, 60% 100%, 60% 65%, 0 65%)",
      star: "polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 95%, 50% 72%, 21% 95%, 32% 57%, 2% 35%, 39% 35%)",
      plus: "polygon(35% 0, 65% 0, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0 65%, 0 35%, 35% 35%)",
    };
    put("clipPath", masks[s.mask.shape || "circle"] || masks.circle);
  }
  if (s.filters) {
    const f = s.filters;
    const filters = [
      f.blur ? `blur(${f.blur}px)` : "",
      f.brightness !== undefined ? `brightness(${f.brightness}%)` : "",
      f.contrast !== undefined ? `contrast(${f.contrast}%)` : "",
      f.saturation !== undefined ? `saturate(${f.saturation}%)` : "",
      f.hue ? `hue-rotate(${f.hue}deg)` : "",
      f.grayscale ? `grayscale(${f.grayscale}%)` : "",
      f.sepia ? `sepia(${f.sepia}%)` : "",
      f.invert ? `invert(${f.invert}%)` : "",
    ].filter(Boolean);
    if (filters.length) put("filter", filters.join(" "));
  }

  // CONNECT_PUBLIC_WIDGET_FLEX_DISPLAY_PARITY_V1
  // Keep widget-level flex alignment and spacing controls active in published output.
  const isLayoutNode = ["section", "inner-section", "container", "row", "column", "grid", "sidebar"].includes(node.type);
  if (
    !isLayoutNode &&
    !style.display &&
    [style.flexDirection, style.justifyContent, style.alignItems, style.alignContent, style.flexWrap, style.gap, style.rowGap, style.columnGap]
      .some((value) => value !== undefined && value !== null && value !== "")
  ) {
    style.display = "flex";
  }

  return style as CSSProperties;
}

function layoutChildrenStyle(): CSSProperties {
  // The public DOM consumes CSS variables instead of hard-coded inline values.
  // Device media rules can therefore override them with normal cascade rules.
  const childrenStyle: CSSProperties = {
    display: "var(--builder-layout-display, flex)",
    flexDirection: "var(--builder-layout-flex-direction, column)" as CSSProperties["flexDirection"],
    justifyContent: "var(--builder-layout-justify-content, flex-start)",
    justifyItems: "var(--builder-layout-justify-items, stretch)",
    alignItems: "var(--builder-layout-align-items, stretch)",
    alignContent: "var(--builder-layout-align-content, stretch)",
    flexWrap: "var(--builder-layout-flex-wrap, nowrap)" as CSSProperties["flexWrap"],
    rowGap: "var(--builder-layout-row-gap, var(--builder-layout-gap, 0px))",
    columnGap: "var(--builder-layout-column-gap, var(--builder-layout-gap, 0px))",
    gridTemplateColumns: "var(--builder-layout-grid-template-columns, none)",
    gridTemplateRows: "var(--builder-layout-grid-template-rows, auto)",
    gridAutoColumns: "var(--builder-layout-grid-auto-columns, auto)",
    gridAutoRows: "var(--builder-layout-grid-auto-rows, auto)",
    gridAutoFlow: "var(--builder-layout-grid-auto-flow, row)",
    width: "var(--builder-layout-width, 100%)",
    // CONNECT_PUBLIC_FLEX_ALIGNMENT_FILL_V1: height is enabled only for vertical Flex layouts via responsive CSS variables.
    height: "var(--builder-layout-height, auto)",
    minHeight: "var(--builder-layout-min-height, auto)",
    maxWidth: "var(--builder-layout-max-width, 100%)",
    marginLeft: "var(--builder-layout-margin-left, 0px)",
    marginRight: "var(--builder-layout-margin-right, 0px)",
    boxSizing: "border-box",
  };
  return childrenStyle;
}

function nodeStyle(node: BuilderNode): CSSProperties {
  const devices = ["desktop", "tablet", "mobile"] as const;
  const resolved = devices.map((device) => nodeStyleForDevice(node, device));
  const keys = new Set<string>();
  for (const value of resolved) {
    Object.keys(value).forEach((key) => keys.add(key));
  }
  for (const device of devices) {
    const resolvedStyles = resolveBuilderStyles(node.styles, device);
    for (const state of ["hover"] as const) {
      const interaction = resolveBuilderStyleInteraction(resolvedStyles, state);
      const interactionNode = {
        ...node,
        styles: { ...resolvedStyles, ...interaction },
      };
      Object.keys(nodeStyleForDevice(interactionNode, device)).forEach((key) =>
        keys.add(key),
      );
    }
  }

  const result: Record<string, string | number> = {};
  // Flex sizing properties always read from CSS variables so parent Flex
  // layout rules can size children without competing with inline styles.
  keys.add("flexGrow");
  keys.add("flexShrink");
  keys.add("flexBasis");
  keys.add("maxWidth");
  keys.add("minWidth");
  // Public View: do not emit saved flex-basis for individual widgets.
  // Container and other layout nodes retain their existing flex sizing.
  if (!["section", "inner-section", "container", "row", "column", "grid", "sidebar"].includes(node.type)) {
    keys.delete("flexBasis");
  }
  for (const key of keys) {
    if (key === "gap" && ["section", "inner-section", "container", "row", "column", "grid", "sidebar"].includes(node.type)) {
      continue;
    }
    const desktopValue = (resolved[0] as Record<string, unknown>)[key];
    const defaultDisplay: Record<string, string> = {
      section: "block", container: "block", row: "block", column: "block", grid: "block",
      button: "inline-flex", icon: "inline-flex", "icon-box": "flex", "icon-list": "flex",
      "social-icons": "flex", "image-carousel": "flex", "media-carousel": "flex",
      "post-info": "flex", "author-box": "flex", "search-form": "flex", "price-list": "grid",
      "posts": "grid", "loop-grid": "grid", "loop-carousel": "flex", "post-tabs": "block",
    };
    let fallback = desktopValue === undefined ? "initial" : String(desktopValue);
    if (desktopValue === undefined) {
      if (key === "display") fallback = defaultDisplay[node.type] || "block";
      else if (key === "maxWidth") fallback = "100%";
      else if (key === "minWidth") fallback = "0";
    }
    const variableName = `--builder-style-${cssPropertyName(key)}`;
    result[key] = `var(${variableName}, ${fallback})`;
  }
  return result as CSSProperties;
}

function cssPropertyName(property: string): string {
  if (property.startsWith("Webkit")) {
    return `-webkit-${property.slice(6).replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
  }
  return property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function responsiveCss(nodes: BuilderNode[], documentSelector: string): string {
  const rules: string[] = [];
  const layoutTypes = new Set(["section", "inner-section", "container", "row", "column", "grid", "sidebar"]);
  const rootNodeIds = new Set(nodes.map((node) => node.id));
  const devices = ["desktop", "tablet", "mobile"] as const;

  // BUILDER_NODE_STYLE_VARIABLE_SCOPE_V1
  // CSS custom properties inherit by default. A nested Builder node must not
  // accidentally reuse its parent's margin, padding, gap, width, background,
  // flex or alignment variables. Normal inherited typography/color remain
  // inherited through their real CSS properties and existing var() fallbacks.
  const nodeScopedStyleVariables = [
    "align-content", "align-items", "align-self", "background-attachment",
    "background-color", "background-image", "background-position", "background-repeat", "background-size",
    "border-bottom-color", "border-bottom-style", "border-bottom-width",
    "border-left-color", "border-left-style", "border-left-width",
    "border-radius", "border-right-color", "border-right-style", "border-right-width",
    "border-top-color", "border-top-style", "border-top-width", "box-shadow",
    "display", "filter", "flex-basis", "flex-direction", "flex-grow", "flex-shrink", "flex-wrap",
    "gap", "grid-auto-columns", "grid-auto-flow", "grid-auto-rows", "grid-column",
    "grid-row", "grid-template-columns", "grid-template-rows", "height", "justify-content",
    "justify-items", "justify-self", "margin", "max-height", "max-width", "min-height", "min-width",
    "mix-blend-mode", "opacity", "order", "overflow", "padding", "position", "row-gap", "column-gap",
    "clip-path", "transform", "transform-origin", "transition", "transition-duration",
    "width", "z-index", "top", "right", "bottom", "left",
  ] as const;
  const layoutScopedStyleVariables = [
    "align-content", "align-items", "column-gap", "display", "flex-direction", "flex-wrap",
    "gap", "grid-auto-columns", "grid-auto-flow", "grid-auto-rows", "grid-template-columns",
    "grid-template-rows", "justify-content", "justify-items", "margin-left", "margin-right",
    "max-width", "min-height", "row-gap", "width", "height",
  ] as const;
  const nodeScopeDeclarations = nodeScopedStyleVariables
    .map((property) => `--builder-style-${property}:initial`)
    .join(";");
  const layoutScopeDeclarations = layoutScopedStyleVariables
    .map((property) => `--builder-layout-${property}:initial`)
    .join(";");
  // These reset rules are emitted before per-node responsive rules below.
  // Node-specific values later in the stylesheet override the reset at equal specificity.
  rules.push(`${documentSelector} [data-builder-node-id]{${nodeScopeDeclarations}}`);
  rules.push(`${documentSelector} [data-builder-layout-children]{${layoutScopeDeclarations}}`);

  const cssValue = (value: unknown): string | undefined => {
    if (typeof value !== "string" && typeof value !== "number") return undefined;
    const normalized = String(value).trim();
    if (!normalized || /[;{}<>]/.test(normalized)) return undefined;
    return /^[\w\s#.,%()+/:'"-]+$/.test(normalized) ? normalized : undefined;
  };
  const cssWidthValue = (value: unknown) => {
    if (typeof value === "number") {
      return Number.isFinite(value) && value >= 0 ? `${value}px` : undefined;
    }
    return cssValue(value);
  };
  const constrainedMaxWidth = (value: unknown) => {
    const normalized = cssWidthValue(value);
    if (
      !normalized ||
      /^(none|auto|fit-content|max-content|min-content|stretch|initial|inherit|unset)$/i.test(normalized)
    ) {
      return "100%";
    }
    return `min(100%, ${normalized})`;
  };
  const constrainedMinWidth = (value: unknown) => {
    const normalized = cssWidthValue(value);
    if (
      !normalized ||
      /^(none|auto|fit-content|max-content|min-content|stretch|initial|inherit|unset)$/i.test(normalized)
    ) {
      return "0";
    }
    return `min(100%, ${normalized})`;
  };

  const collect = (node: BuilderNode) => {
    const selector = `${documentSelector} [data-builder-node-id=${JSON.stringify(node.id)}]`;
    const childrenSelector = `${documentSelector} [data-builder-layout-children=${JSON.stringify(node.id)}]`;

    for (const device of devices) {
      const style = resolveBuilderStyles(node.styles, device);
      const rawNodeStyle = nodeStyleForDevice(node, device) as Record<string, unknown>;
      const root = new Map<string, string>();
      const layout = new Map<string, string>();
      const widgetProps = resolveBuilderProps(node.props, device);
      const children = node.children || [];

      const add = (target: Map<string, string>, property: string, value: unknown) => {
        const normalized = cssValue(value);
        if (normalized !== undefined) target.set(property, normalized);
      };

      // Every Builder Style property is expressed as a CSS variable. This
      // keeps base and responsive rules in the stylesheet, not inline style.
      for (const [property, value] of Object.entries(rawNodeStyle)) {
        if (property === "display" && layoutTypes.has(node.type)) {
          const hidden = value === "none";
          add(root, "display", hidden ? "none" : "block");
        } else {
          add(root, cssPropertyName(property), value);
        }
      }
      // CONNECT_PUBLIC_BUTTON_NODE_STYLE_SCOPE_V1
      // Button defaults are defined on the Button node itself. Without this,
      // inherited --builder-style-* variables from a parent Container/Section
      // can accidentally replace the Button widget defaults in Public View.
      if (node.type === "button") {
        const buttonDefaultVariables: Record<string, string> = {
          display: "inline-flex",
          flexDirection: widgetProps.iconPosition === "after" ? "row-reverse" : "row",
          alignItems: "center",
          justifyContent: "center",
          width: "fit-content",
          minWidth: "0px",
          maxWidth: "100%",
          height: "auto",
          flexGrow: "0",
          flexShrink: "1",
          flexBasis: "auto",
          alignSelf: "auto",
          padding: "10px 18px",
          margin: "0px",
          borderRadius: "5px",
          borderTopStyle: "none",
          borderRightStyle: "none",
          borderBottomStyle: "none",
          borderLeftStyle: "none",
          borderTopWidth: "0px",
          borderRightWidth: "0px",
          borderBottomWidth: "0px",
          borderLeftWidth: "0px",
          borderTopColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: "transparent",
          borderLeftColor: "transparent",
          backgroundColor: "#0c2f55",
          backgroundImage: "none",
          backgroundPosition: "center",
          backgroundSize: "auto",
          backgroundRepeat: "repeat",
          backgroundAttachment: "scroll",
          color: "#ffffff",
          fontFamily: "inherit",
          fontSize: "13px",
          fontWeight: "600",
          lineHeight: "inherit",
          letterSpacing: "inherit",
          textAlign: "center",
          textTransform: "inherit",
          textDecoration: "none",
          boxShadow: "none",
          opacity: "1",
          transform: "none",
          transformOrigin: "center center",
          transition: "none",
        };
        for (const [property, fallback] of Object.entries(buttonDefaultVariables)) {
          const cssProperty = cssPropertyName(property);
          if (!root.has(cssProperty)) root.set(cssProperty, fallback);
        }
        // Canvas Button has no extra icon gap unless the widget explicitly sets one.
        const configuredIconGap = widgetProps.iconGap;
        const iconGapValue = typeof configuredIconGap === "number"
          ? `${configuredIconGap}px`
          : cssValue(configuredIconGap) ?? "0px";
        if (!root.has("--builder-prop-iconGap")) {
          root.set("--builder-prop-iconGap", iconGapValue);
        }
      }
      const combinedRootMargin = combineBuilderSpacing(
        responsive(style.margin, device),
        responsive(style.styleMargin, device),
      );
      const isZeroMargin = (value: string | undefined) =>
        !value || /^(?:[+-]?0+(?:\.0+)?)(?:px|rem|em|%)?$/i.test(value.trim());
      const rootWidthText = String(rawNodeStyle.width ?? "").trim().toLowerCase();
      const isFixedExplicitLayoutWidth =
        layoutTypes.has(node.type) &&
        Boolean(rootWidthText) &&
        !["100%", "auto", "fit-content", "max-content", "min-content", "initial", "inherit", "unset", "none"].includes(rootWidthText) &&
        !/^[-+]?(?:\d+\.?\d*|\.\d+)%$/.test(rootWidthText);
      const isFixedWidthRoot =
        rootNodeIds.has(node.id) &&
        ["section", "inner-section", "container"].includes(node.type) &&
        isFixedExplicitLayoutWidth;
      const hasExplicitHorizontalAlign = Boolean(responsive(style.horizontalAlign, device));

      if (
        isFixedWidthRoot &&
        !hasExplicitHorizontalAlign &&
        isZeroMargin(combinedRootMargin?.left) &&
        isZeroMargin(combinedRootMargin?.right)
      ) {
        const marginTop = combinedRootMargin?.top || "0px";
        const marginBottom = combinedRootMargin?.bottom || "0px";
        add(root, "margin", `${marginTop} auto ${marginBottom} auto`);
      }
      // Fixed layout widths must never push a published page beyond its
      // viewport. Preserve the entered width while it fits, and use it as the
      // max-width ceiling when the viewport or parent is narrower.
      const explicitRootMaxWidth = responsive(style.maxWidth, device);
      add(
        root,
        "max-width",
        constrainedMaxWidth(
          explicitRootMaxWidth || (isFixedExplicitLayoutWidth ? rawNodeStyle.width : undefined),
        ),
      );
      add(root, "min-width", constrainedMinWidth(responsive(style.minWidth, device)));

      // Layout properties belong to the inner layout wrapper. The same model
      // is used in Desktop, Tablet and Mobile, with each device resolving its
      // own merged values (Tablet/Mobile inherit directly from Desktop).
      if (layoutTypes.has(node.type)) {
        const display = responsive(style.display, device) || (node.type === "grid" ? "grid" : "flex");
        const direction = responsive(style.direction, device) || (node.type === "row" ? "row" : "column");
        add(layout, "display", display);
        add(layout, "flex-direction", direction);
        add(layout, "justify-content", responsive(style.justifyContent, device) || "flex-start");
        add(layout, "justify-items", responsive(style.justifyItems, device) || "stretch");
        add(layout, "align-items", responsive(style.alignItems, device) || "stretch");
        add(layout, "align-content", responsive(style.alignContent, device) || "stretch");
        add(layout, "flex-wrap", responsive(style.flexWrap, device) || "nowrap");
        add(layout, "gap", responsive(style.gap, device) || "0px");
        add(layout, "row-gap", responsive(style.rowGap, device) || responsive(style.gap, device) || "0px");
        add(layout, "column-gap", responsive(style.columnGap, device) || responsive(style.gap, device) || "0px");
        add(layout, "grid-template-columns", responsive(style.gridTemplateColumns, device) || (display === "grid" ? `repeat(${Math.max(1, Math.min(6, children.length || 2))}, minmax(0, 1fr))` : "none"));
        add(layout, "grid-template-rows", responsive(style.gridTemplateRows, device) || "auto");
        add(layout, "grid-auto-columns", responsive(style.gridAutoColumns, device) || "auto");
        add(layout, "grid-auto-rows", responsive(style.gridAutoRows, device) || "auto");
        add(layout, "grid-auto-flow", responsive(style.gridAutoFlow, device) || "row");
        // CONNECT_PUBLIC_FLEX_ALIGNMENT_FILL_V1
        if (display === "flex" && direction.startsWith("column")) {
          add(layout, "height", "100%");
          add(layout, "min-height", "100%");
        }

        if (["section", "inner-section", "container"].includes(node.type)) {
          const contentWidth = widgetProps.contentWidth || "boxed";
          const containerWidth = widgetProps.containerWidth || "1200px";
          add(layout, "width", "100%");
          add(layout, "max-width", contentWidth === "full" ? "none" : containerWidth);
          add(layout, "margin-left", "auto");
          add(layout, "margin-right", "auto");
        }

        // Layout children fill the row equally when their parent is a flex row.
        // Explicit width / flex sizing remains authoritative.
        const childRules: string[] = [];
        if (display === "flex" && direction.startsWith("row")) {
          const getGapAdjustedFlexBasis = (basisCandidate: string): string | null => {
            const basisMatch = basisCandidate.trim().match(/^(\d+(?:\.\d+)?)%$/);
            if (!basisMatch) return null;
            if (String(responsive(style.flexWrap, device) || "nowrap") !== "nowrap") return null;

            const flowChildren = children.filter((sibling) => {
              if (sibling.enabled === false) return false;
              return responsive(resolveBuilderStyles(sibling.styles, device).display, device) !== "none";
            });
            const gapText = String(
              responsive(style.columnGap, device) || responsive(style.gap, device) || "0px",
            ).trim();
            const gapMatch = gapText.match(/^(-?(?:\d+\.?\d*|\.\d+))(px|rem|em|vw|vh|%)$/i);
            if (!gapMatch) return null;

            const totalExplicitPercent = flowChildren.reduce((total, sibling) => {
              const siblingStyle = resolveBuilderStyles(sibling.styles, device);
              const siblingWidthMode = sibling.advanced?.widthMode;
              const siblingMode = typeof siblingWidthMode === "string"
                ? siblingWidthMode
                : siblingWidthMode?.[device] ?? siblingWidthMode?.desktop ?? "default";
              const siblingWidth = String(responsive(siblingStyle.width, device) || "").trim();
              const siblingBasis = String(responsive(siblingStyle.flexBasis, device) || "").trim();
              const siblingIsAuto = !siblingWidth || siblingWidth.toLowerCase() === "auto";
              const siblingDefaultFull = siblingWidth === "100%" && siblingMode === "default";
              const siblingHasExplicitWidth =
                (!siblingIsAuto && !siblingDefaultFull) ||
                (siblingMode === "custom" && !siblingIsAuto) ||
                siblingMode === "full" ||
                siblingMode === "inline";
              const siblingHasExplicitBasis = Boolean(
                siblingBasis && siblingBasis !== "0%" && siblingBasis.toLowerCase() !== "auto",
              );
              const siblingCandidate = siblingHasExplicitBasis
                ? siblingBasis
                : siblingHasExplicitWidth
                  ? siblingWidth
                  : "";
              const match = siblingCandidate.match(/^(\d+(?:\.\d+)?)%$/);
              return total + (match ? Number(match[1]) : 0);
            }, 0);
            if (totalExplicitPercent > 100.001) return null;

            const percentage = Number(basisMatch[1]);
            const totalGap = Math.max(0, Number(gapMatch[1])) * Math.max(0, flowChildren.length - 1);
            const reduction = totalGap * percentage / 100;
            if (reduction <= 0.00001) return String(percentage) + "%";
            return "calc(" + percentage + "% - " + Number(reduction.toFixed(4)) + gapMatch[2] + ")";
          };
          // CONNECT_PUBLIC_PERCENT_FLEX_BASIS_V1
          for (const child of children) {
            const childStyle = resolveBuilderStyles(child.styles, device);
            const childWidthMode = child.advanced?.widthMode;
            const resolvedWidthMode = typeof childWidthMode === "string"
              ? childWidthMode
              : childWidthMode?.[device] ?? childWidthMode?.desktop ?? "default";
            const childWidth = responsive(childStyle.width, device);
            const childFlexBasis = responsive(childStyle.flexBasis, device);
            const childFlexGrow = responsive(childStyle.flexGrow, device);
            const childFlexShrink = responsive(childStyle.flexShrink, device);
            const widthText = String(childWidth || "").trim();
            const basisText = String(childFlexBasis || "").trim();
            const isAutoWidth = !widthText || widthText.toLowerCase() === "auto";
            const isDefaultFullWidth = widthText === "100%" && resolvedWidthMode === "default";
            const hasCustomWidth = Boolean(
              (!isAutoWidth && !isDefaultFullWidth) ||
              resolvedWidthMode === "custom" ||
              resolvedWidthMode === "full" ||
              resolvedWidthMode === "inline"
            );
            const hasExplicitBasis = Boolean(basisText && basisText !== "0%" && basisText.toLowerCase() !== "auto");
            const configuredGrow = Number(childFlexGrow || 0);
            const configuredShrink = Number(childFlexShrink);
            const childMinWidth = constrainedMinWidth(responsive(childStyle.minWidth, device));
            const childMaxWidth = constrainedMaxWidth(responsive(childStyle.maxWidth, device));

            if (!layoutTypes.has(child.type)) {
              // Default widgets in a Row share the row; explicit widget widths/basis remain fixed.
              const isCustomFlexWidget = hasCustomWidth || hasExplicitBasis || configuredGrow > 0;
              const widgetBasis = hasCustomWidth
                ? (basisText && basisText !== "0%" ? basisText : widthText)
                : (basisText || "0%");
              const widgetFlexBasis = cssValue(widgetBasis) || "0%";
              const widgetFlexGrow = isCustomFlexWidget
                ? (hasCustomWidth ? 0 : Math.max(0, Number.isFinite(configuredGrow) ? configuredGrow : 0))
                : 1;
              const widgetFlexShrink = childFlexShrink !== undefined && Number.isFinite(configuredShrink)
                ? Math.max(0, configuredShrink)
                : 1;
              childRules.push(
                `${childrenSelector} > [data-builder-node-id=${JSON.stringify(child.id)}]{--builder-style-flex-grow:${widgetFlexGrow};--builder-style-flex-shrink:${widgetFlexShrink};--builder-style-flex-basis:auto;flex-basis:auto!important;--builder-style-min-width:${childMinWidth};--builder-style-max-width:${childMaxWidth};flex-basis:auto!important;box-sizing:border-box}`,
              );
              continue;
            }

            const hasCustomLayoutBasis = hasExplicitBasis;
            const hasCustomLayoutWidth = hasCustomWidth || hasCustomLayoutBasis;
            const basisCandidate = hasCustomLayoutWidth
              ? (basisText && basisText !== "0%" ? basisText : widthText)
              : (basisText || "0%");
            const gapAdjustedBasis = getGapAdjustedFlexBasis(basisCandidate);
            const flexBasis = cssValue(gapAdjustedBasis ?? basisCandidate) || "0%";
            const flexGrow = childFlexGrow !== undefined && Number.isFinite(configuredGrow)
              ? Math.max(0, configuredGrow)
              : hasCustomLayoutWidth
                ? 0
                : 1;
            const flexShrink = gapAdjustedBasis !== null
              ? 0
              : childFlexShrink !== undefined && Number.isFinite(configuredShrink)
                ? Math.max(0, configuredShrink)
                : hasCustomLayoutWidth
                  ? 0
                  : 1;
            childRules.push(
              `${childrenSelector} > [data-builder-node-id=${JSON.stringify(child.id)}]{--builder-style-flex-grow:${flexGrow};--builder-style-flex-shrink:${flexShrink};--builder-style-flex-basis:${flexBasis};--builder-style-min-width:${childMinWidth};--builder-style-max-width:${childMaxWidth};box-sizing:border-box}`,
            );
          }
        } else if (display === "flex" && direction.startsWith("column")) {
          const parentAlignItems = String(responsive(style.alignItems, device) || "stretch");
          // In a vertical Flex parent, default Containers and widgets stretch
          // to the available width. Explicit custom widths remain untouched.
          for (const child of children) {
            const childStyle = resolveBuilderStyles(child.styles, device);
            const childWidthMode = child.advanced?.widthMode;
            const resolvedWidthMode = typeof childWidthMode === "string"
              ? childWidthMode
              : childWidthMode?.[device] ?? childWidthMode?.desktop ?? "default";
            const widthText = String(responsive(childStyle.width, device) || "").trim();
            const basisText = String(responsive(childStyle.flexBasis, device) || "").trim();
            const isAutoWidth = !widthText || widthText.toLowerCase() === "auto";
            const isDefaultFullWidth = widthText === "100%" && resolvedWidthMode === "default";
            const hasCustomWidth = Boolean(
              (!isAutoWidth && !isDefaultFullWidth) ||
              (resolvedWidthMode === "custom" && !isAutoWidth) ||
              resolvedWidthMode === "full" ||
              resolvedWidthMode === "inline" ||
              (basisText && basisText !== "0%" && basisText.toLowerCase() !== "auto"),
            );
            if (!hasCustomWidth) {
              if (parentAlignItems === "stretch") {
                childRules.push(
                  `${childrenSelector} > [data-builder-node-id=${JSON.stringify(child.id)}]{width:100%;--builder-style-width:100%;--builder-style-min-width:0;--builder-style-max-width:100%;align-self:stretch;box-sizing:border-box}`,
                );
              } else {
                const explicitAlignSelf = responsive(childStyle.alignSelf, device);
                const declarations = ["width:auto!important", "--builder-style-width:auto", "box-sizing:border-box"];
                if (!explicitAlignSelf) declarations.push("align-self:auto");
                childRules.push(`${childrenSelector} > [data-builder-node-id=${JSON.stringify(child.id)}]{${declarations.join(";")}}`);
              }
            }
          }
        } else if (display === "grid") {
          // Grid cells fill their own track unless the child has a saved custom width.
          for (const child of children) {
            const childStyle = resolveBuilderStyles(child.styles, device);
            const childWidthMode = child.advanced?.widthMode;
            const resolvedWidthMode = typeof childWidthMode === "string"
              ? childWidthMode
              : childWidthMode?.[device] ?? childWidthMode?.desktop ?? "default";
            const widthText = String(responsive(childStyle.width, device) || "").trim();
            const basisText = String(responsive(childStyle.flexBasis, device) || "").trim();
            const isAutoWidth = !widthText || widthText.toLowerCase() === "auto";
            const isDefaultFullWidth = widthText === "100%" && resolvedWidthMode === "default";
            const hasCustomWidth = Boolean(
              (!isAutoWidth && !isDefaultFullWidth) ||
              (resolvedWidthMode === "custom" && !isAutoWidth) ||
              resolvedWidthMode === "full" ||
              resolvedWidthMode === "inline" ||
              (basisText && basisText !== "0%" && basisText.toLowerCase() !== "auto"),
            );
            if (!hasCustomWidth) {
              childRules.push(
                `${childrenSelector} > [data-builder-node-id=${JSON.stringify(child.id)}]{width:100%;--builder-style-width:100%;--builder-style-min-width:0;--builder-style-max-width:100%;align-self:stretch;box-sizing:border-box}`,
              );
            }
          }
        } else if (display === "block") {
          // Block is intentionally stacked: each Container box occupies a full row.
          for (const child of children) {
            const isLayoutChild = layoutTypes.has(child.type);
            if (!isLayoutChild) {
              const childStyle = resolveBuilderStyles(child.styles, device);
              const childWidthMode = child.advanced?.widthMode;
              const resolvedWidthMode = typeof childWidthMode === "string"
                ? childWidthMode
                : childWidthMode?.[device] ?? childWidthMode?.desktop ?? "default";
              const widthText = String(responsive(childStyle.width, device) || "").trim();
              const basisText = String(responsive(childStyle.flexBasis, device) || "").trim();
              const isAutoWidth = !widthText || widthText.toLowerCase() === "auto";
              const isDefaultFullWidth = widthText === "100%" && resolvedWidthMode === "default";
              const hasCustomWidth = Boolean(
                (!isAutoWidth && !isDefaultFullWidth) ||
                (resolvedWidthMode === "custom" && !isAutoWidth) ||
                resolvedWidthMode === "full" ||
                resolvedWidthMode === "inline" ||
                (basisText && basisText !== "0%" && basisText.toLowerCase() !== "auto"),
              );
              if (hasCustomWidth) continue;
            }
            childRules.push(
              `${childrenSelector} > [data-builder-node-id=${JSON.stringify(child.id)}]{width:100%;--builder-style-width:100%;--builder-style-flex-grow:0;--builder-style-flex-shrink:1;--builder-style-flex-basis:100%;--builder-style-min-width:0;--builder-style-max-width:100%;align-self:stretch;box-sizing:border-box}`,
            );
          }
        }
        if (childRules.length) {
          const selectorText = childRules.join("");
          if (device === "desktop") rules.push(selectorText);
          else {
            const media = device === "tablet"
              ? "@media (min-width: 768px) and (max-width: 1024px)"
              : "@media (max-width: 767px)";
            rules.push(`${media}{${selectorText}}`);
          }
        }
      }

      // Device-specific visual widget settings. Content fields remain shared.
      const responsivePropValues = device === "desktop"
        ? {}
        : getResponsiveBuilderPropOverrides(node, device);
      for (const [key, value] of Object.entries(responsivePropValues)) {
        if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(key)) continue;
        const pixelProperties = new Set(["size", "iconSize", "buttonSize", "mobileIconSize"]);
        const normalizedValue = typeof value === "number" && pixelProperties.has(key) ? `${value}px` : value;
        add(root, `--builder-prop-${key}`, normalizedValue);
      }

      if (node.type === "button" && Object.prototype.hasOwnProperty.call(responsivePropValues, "iconPosition")) {
        add(root, "display", "inline-flex");
        add(root, "flex-direction", responsivePropValues.iconPosition === "after" ? "row-reverse" : "row");
        add(root, "align-items", "center");
      }
      if (node.type === "icon-box" && Object.prototype.hasOwnProperty.call(responsivePropValues, "iconPosition")) {
        const position = responsivePropValues.iconPosition;
        add(root, "display", "flex");
        add(root, "flex-direction", position === "left" ? "row" : position === "right" ? "row-reverse" : position === "bottom" ? "column-reverse" : "column");
        add(root, "align-items", "center");
      }
      if (node.type === "image-box") {
        const imageAlignment = String(widgetProps.imageAlignment || "center");
        add(root, "--builder-prop-image-box-image-alignment", imageAlignment);
        add(
          root,
          "--builder-prop-image-box-image-align-self",
          imageAlignment === "left" || imageAlignment === "top"
            ? "flex-start"
            : imageAlignment === "right" || imageAlignment === "bottom"
              ? "flex-end"
              : "center",
        );
        add(
          root,
          "--builder-prop-image-box-content-alignment",
          widgetProps.contentAlignment || "center",
        );
      }
      if (node.type === "social-icons" && Object.prototype.hasOwnProperty.call(responsivePropValues, "shape")) {
        const selectedShape = responsivePropValues.shape;
        add(root, "--builder-prop-shape-radius", selectedShape === "square" ? "4px" : selectedShape === "rounded" ? "10px" : "999px");
      }
      if (node.type === "social-icons" && Object.prototype.hasOwnProperty.call(responsivePropValues, "layoutMode")) {
        const selectedLayoutMode = responsivePropValues.layoutMode;
        add(root, "--builder-prop-social-layout-direction", selectedLayoutMode === "block" ? "column" : "row");
        add(root, "--builder-prop-social-layout-wrap", selectedLayoutMode === "block" ? "nowrap" : "wrap");
      }

      if (node.type === "icon-list") {
        if (Object.prototype.hasOwnProperty.call(responsivePropValues, "listAlignment")) {
          const selectedAlignment = responsivePropValues.listAlignment;
          const flexAlignment = selectedAlignment === "center" ? "center" : selectedAlignment === "right" ? "flex-end" : "flex-start";
          const gridAlignment = selectedAlignment === "center" ? "center" : selectedAlignment === "right" ? "end" : "start";
          add(root, "--builder-prop-list-align", flexAlignment);
          add(root, "--builder-prop-list-justify", flexAlignment);
          add(root, "--builder-prop-list-justify-items", gridAlignment);
        }
        if (Object.prototype.hasOwnProperty.call(responsivePropValues, "layout")) {
          const selectedLayout = responsivePropValues.layout;
          if (selectedLayout === "grid") {
            add(root, "display", "grid");
            add(root, "grid-template-columns", `repeat(${Number(widgetProps.columns || 2)}, minmax(0, 1fr))`);
          } else if (selectedLayout === "inline") {
            add(root, "display", "flex");
            add(root, "flex-direction", "row");
            add(root, "flex-wrap", "wrap");
            add(root, "grid-template-columns", "none");
          } else {
            add(root, "display", "flex");
            add(root, "flex-direction", "column");
            add(root, "flex-wrap", "nowrap");
            add(root, "grid-template-columns", "none");
          }
        } else if (Object.prototype.hasOwnProperty.call(responsivePropValues, "columns") && widgetProps.layout === "grid") {
          add(root, "grid-template-columns", `repeat(${Number(widgetProps.columns || 2)}, minmax(0, 1fr))`);
        }
        if (
          Object.prototype.hasOwnProperty.call(responsivePropValues, "divider") ||
          Object.prototype.hasOwnProperty.call(responsivePropValues, "dividerColor")
        ) {
          const showDivider = Boolean(responsivePropValues.divider ?? widgetProps.divider);
          const dividerColor = cssValue(responsivePropValues.dividerColor ?? widgetProps.dividerColor) || "#e2e8f0";
          add(root, "--builder-prop-divider-border", showDivider ? `1px solid ${dividerColor}` : "none");
          add(root, "--builder-prop-divider-padding", showDivider ? "8px" : "0px");
        }
      }
      if (node.type === "tabs" && Object.prototype.hasOwnProperty.call(responsivePropValues, "tabAlignment")) {
        const selectedAlignment = responsivePropValues.tabAlignment;
        add(root, "--builder-prop-tab-justify", selectedAlignment === "center" ? "center" : selectedAlignment === "right" ? "flex-end" : "flex-start");
      }

      if (node.type === "social-icons") {
        const selectedAlignment = String(widgetProps.horizontalAlignment || widgetProps.alignment || "inherit");
        const selectedLayoutMode = String(widgetProps.layoutMode || "inline");
        const isInherited = selectedAlignment === "inherit";
        const isBlock = selectedLayoutMode === "block";
        const flexAlignment = selectedAlignment === "center" ? "center"
          : selectedAlignment === "right" ? "flex-end"
          : "flex-start";
        add(root, "--builder-prop-social-justify", !isInherited && !isBlock ? flexAlignment : "flex-start");
        add(root, "--builder-prop-social-align-items", isInherited ? (isBlock ? "flex-start" : "center") : isBlock ? flexAlignment : "center");
        add(root, "--builder-prop-social-width", isInherited ? "var(--builder-style-width, auto)" : "var(--builder-style-width, 100%)");
      }
      if (node.type === "social-icons") {
        const selectedAlignment = String(widgetProps.horizontalAlignment || widgetProps.alignment || "inherit");
        const selectedWidthMode = responsive(node.advanced?.widthMode, device) || "default";
        const socialWidth = selectedAlignment === "inherit" && selectedWidthMode === "default"
          ? "fit-content"
          : (responsive(style.width, device) || "100%");
        add(root, "--builder-prop-social-width", socialWidth);
      }

      const hidden =
        (device === "desktop" && node.advanced?.hideOnDesktop) ||
        (device === "tablet" && node.advanced?.hideOnTablet) ||
        (device === "mobile" && node.advanced?.hideOnMobile);
      if (hidden) add(root, "display", "none");
      else if (node.advanced?.hideOnDesktop) add(root, "display", layoutTypes.has(node.type) ? "block" : (rawNodeStyle.display as string) || "block");

      const selectorRules: string[] = [];
      if (node.type === "image-box" || node.type === "icon-box") {
        const boxPrefix = node.type === "image-box" ? "image-box" : "icon-box";
        const titleStyle = node.type === "image-box" ? style.imageBoxTitle : style.iconBoxTitle;
        const descriptionStyle = node.type === "image-box" ? style.imageBoxDescription : style.iconBoxDescription;
        const addBoxTextStyles = (
          target: "title" | "description",
          textStyle: BuilderStyle["imageBoxTitle"],
          hover: boolean,
        ) => {
          if (!textStyle) return;
          const declarations = new Map<string, string>();
          const addDeclaration = (property: string, value: unknown) => {
            const normalized = cssValue(value);
            if (normalized !== undefined) declarations.set(property, normalized);
          };
          addDeclaration("color", hover ? textStyle.hoverColor : textStyle.color);
          const typography = hover ? textStyle.hoverTypography : textStyle.typography;
          if (typography) {
            addDeclaration("font-family", typography.fontFamily);
            addDeclaration("font-size", responsive(typography.fontSize, device));
            addDeclaration("font-weight", typography.fontWeight);
            addDeclaration("line-height", typography.lineHeight);
            addDeclaration("letter-spacing", typography.letterSpacing);
            addDeclaration("word-spacing", typography.wordSpacing);
            addDeclaration("font-style", typography.fontStyle);
            addDeclaration("text-transform", typography.textTransform);
            addDeclaration("text-decoration", typography.textDecoration);
            addDeclaration("text-align", responsive(typography.textAlign, device));
            addDeclaration("text-shadow", typography.textShadow);
            addDeclaration("-webkit-text-stroke", typography.textStroke);
          }
          if (!declarations.size) return;
          const elementSelector = `${selector} [data-builder-${boxPrefix}-${target}="true"]`;
          const selectorText = hover ? `${selector}:hover [data-builder-${boxPrefix}-${target}="true"]` : elementSelector;
          selectorRules.push(
            `${selectorText}{${[...declarations.entries()]
              .map(([property, value]) => `${property}:${value}`)
              .join(";")}}`,
          );
        };
        addBoxTextStyles("title", titleStyle, false);
        addBoxTextStyles("description", descriptionStyle, false);
        addBoxTextStyles("title", titleStyle, true);
        addBoxTextStyles("description", descriptionStyle, true);

        if (node.type === "image-box") {
          const addImageBoxImageBorder = (
            border: NonNullable<BuilderStyle["imageBoxImage"]>["border"],
            hover: boolean,
          ) => {
            if (!border) return;
            const declarations = new Map<string, string>();
            const addDeclaration = (property: string, value: unknown) => {
              const normalized = cssValue(value);
              if (normalized !== undefined) declarations.set(property, normalized);
            };
            for (const [property, value] of Object.entries(builderBorderToCssDeclarations(border, device))) {
              addDeclaration(property, value);
            }
            if (!declarations.size) return;
            const imageSelector = `${selector} [data-builder-image-box-image="true"]`;
            const selectorText = hover
              ? `${selector}:hover [data-builder-image-box-image="true"]`
              : imageSelector;
            selectorRules.push(
              `${selectorText}{${[...declarations.entries()]
                .map(([property, value]) => `${property}:${value}`)
                .join(";")}}`,
            );
          };
          addImageBoxImageBorder(style.imageBoxImage?.border, false);
          addImageBoxImageBorder(style.imageBoxImage?.hoverBorder, true);
        }
      }
      if (root.size) {
        selectorRules.push(`${selector}{${[...root.entries()].map(([key, value]) => `${key.startsWith("--") ? key : `--builder-style-${key}`}:${value}`).join(";")}}`);
      }
      if (layout.size) {
        selectorRules.push(`${childrenSelector}{${[...layout.entries()].map(([key, value]) => `--builder-layout-${key}:${value}`).join(";")}}`);
      }
      for (const state of ["hover"] as const) {
        const interaction = resolveBuilderStyleInteraction(style, state);
        const declarations = new Map<string, string>();
        const addStyleVariable = (property: string, value: unknown) =>
          add(declarations, `--builder-style-${cssPropertyName(property)}`, value);
        const interactionColor = responsive(interaction.color, device);
        if (interactionColor !== undefined) {
          addStyleVariable("color", interactionColor);
        }

        if (interaction.background) {
          const interactionBackground = backgroundStyle(interaction.background, device);
          for (const [property, value] of Object.entries(interactionBackground)) {
            addStyleVariable(property, value);
          }
        }

        const interactionBorder = interaction.border;
        if (interactionBorder) {
          for (const [property, value] of Object.entries(builderBorderToCss(interactionBorder, device))) {
            addStyleVariable(property, value);
          }
        }

        if (interaction.typography) {
          const typography = interaction.typography;
          addStyleVariable("fontFamily", typography.fontFamily);
          addStyleVariable("fontSize", responsive(typography.fontSize, device));
          addStyleVariable("fontWeight", typography.fontWeight);
          addStyleVariable("lineHeight", typography.lineHeight);
          addStyleVariable("letterSpacing", typography.letterSpacing);
          addStyleVariable("wordSpacing", typography.wordSpacing);
          addStyleVariable("fontStyle", typography.fontStyle);
          addStyleVariable("textTransform", typography.textTransform);
          addStyleVariable("textDecoration", typography.textDecoration);
          addStyleVariable("textAlign", responsive(typography.textAlign, device));
          addStyleVariable("textShadow", typography.textShadow);
          addStyleVariable("WebkitTextStroke", typography.textStroke);
        }

        if (interaction.blendMode !== undefined) {
          addStyleVariable("mixBlendMode", interaction.blendMode);
        }
        if (interaction.boxShadow !== undefined) {
          addStyleVariable("boxShadow", interaction.boxShadow);
        }
        if (interaction.opacity !== undefined) {
          addStyleVariable("opacity", interaction.opacity);
        }
        if (interaction.transformSettings) {
          addStyleVariable("transform", transformCss(interaction.transformSettings));
          addStyleVariable("transformOrigin", interaction.transformSettings.origin);
        }
        if (interaction.filters) {
          const filters = interaction.filters;
          const filterValue = [
            filters.blur ? `blur(${filters.blur}px)` : "",
            filters.brightness !== undefined ? `brightness(${filters.brightness}%)` : "",
            filters.contrast !== undefined ? `contrast(${filters.contrast}%)` : "",
            filters.saturation !== undefined ? `saturate(${filters.saturation}%)` : "",
            filters.hue ? `hue-rotate(${filters.hue}deg)` : "",
            filters.grayscale ? `grayscale(${filters.grayscale}%)` : "",
            filters.sepia ? `sepia(${filters.sepia}%)` : "",
            filters.invert ? `invert(${filters.invert}%)` : "",
          ].filter(Boolean).join(" ");
          if (filterValue) addStyleVariable("filter", filterValue);
        }

        if (!declarations.size) continue;

        if (node.type === "icon-list") {
          const itemSelector = `${selector} > li:hover`;
          const itemColor = declarations.get("--builder-style-color");
          const itemDeclarations = [...declarations.entries()].map(
            ([property, value]) => `${property}:${value}`,
          );
          if (itemColor) {
            itemDeclarations.push(
              `--builder-prop-icon-list-hover-color:${itemColor}`,
              `color:${itemColor}`,
            );
          }
          selectorRules.push(`${itemSelector}{${itemDeclarations.join(";")}}`);
        } else {
          selectorRules.push(
            `${selector}:hover{${[...declarations.entries()]
              .map(([key, value]) => `${key}:${value}`)
              .join(";")}}`,
          );
        }
      }

      if (selectorRules.length) {
        const selectorText = selectorRules.join("");
        if (device === "desktop") rules.push(selectorText);
        else {
          const media = device === "tablet"
            ? "@media (min-width: 768px) and (max-width: 1024px)"
            : "@media (max-width: 767px)";
          rules.push(`${media}{${selectorText}}`);
        }
      }
    }

    node.children?.forEach(collect);
  };

  nodes.forEach(collect);
  return rules.join("\n");
}

function transformCss(transform: BuilderStyle["transformSettings"]): string | undefined {
  if (!transform) return undefined;
  return [
    `rotateX(${transform.rotateX || 0}deg)`,
    `rotateY(${transform.rotateY || 0}deg)`,
    `rotateZ(${transform.rotateZ || 0}deg)`,
    `scale(${transform.scaleX ?? 1}, ${transform.scaleY ?? 1})`,
    `translate(${transform.translateX || "0"}, ${transform.translateY || "0"})`,
    `skew(${transform.skewX || 0}deg, ${transform.skewY || 0}deg)`,
  ].join(" ");
}


function motionCss(nodes: BuilderNode[]): string {
  const animations = new Set<string>();
  const collect = (node: BuilderNode) => {
    const animation = node.styles.motion?.entranceAnimation;
    if (animation && animation !== "none") animations.add(animation);
    node.children?.forEach(collect);
  };
  nodes.forEach(collect);

  const keyframes: Record<string, string> = {
    fadeIn: "from{opacity:0}to{opacity:1}",
    fadeInUp: "from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}",
    fadeInDown: "from{opacity:0;transform:translateY(-20px)}to{opacity:1;transform:translateY(0)}",
    fadeInLeft: "from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:translateX(0)}",
    fadeInRight: "from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}",
    zoomIn: "from{opacity:0;transform:scale(.85)}to{opacity:1;transform:scale(1)}",
    zoomOut: "from{opacity:0;transform:scale(1.15)}to{opacity:1;transform:scale(1)}",
    slideInUp: "from{transform:translateY(35px)}to{transform:translateY(0)}",
    slideInDown: "from{transform:translateY(-35px)}to{transform:translateY(0)}",
    bounce: "0%,20%,53%,100%{transform:translateY(0)}40%,43%{transform:translateY(-18px)}70%{transform:translateY(-9px)}90%{transform:translateY(-3px)}",
  };
  return [...animations]
    .filter((name) => keyframes[name])
    .map((name) => `@keyframes ${name}{${keyframes[name]}}`)
    .join("\n");
}

function customCss(nodes: BuilderNode[], documentSelector: string): string {
  const rules: string[] = [];
  const collect = (node: BuilderNode) => {
    const css = node.advanced?.customCss || node.styles.customCss;
    if (typeof css === "string" && css.trim()) {
      const selector = `${documentSelector} [data-builder-node-id=${JSON.stringify(node.id)}]`;
      rules.push(css.replace(/\bselector\b/g, selector).replace(/</g, "\\3C "));
    }
    node.children?.forEach(collect);
  };
  nodes.forEach(collect);
  return rules.join("\n");
}

function text(node: BuilderNode): string {
  for (const key of ["text", "content", "title"]) {
    if (typeof node.props[key] === "string") return node.props[key] as string;
  }
  return node.label;
}

function layoutTag(node: BuilderNode) {
  const tag = node.advanced?.htmlTag || node.props.htmlTag;
  switch (tag) {
    case "div":
    case "section":
    case "header":
    case "footer":
    case "nav":
    case "main":
    case "article":
    case "aside":
      return tag;
    default:
      return node.type === "section" ? "section" : "div";
  }
}

export type PublicBuilderPostContext = {
  id: string;
  title: string;
  slug: string;
  kind?: "page" | "post";
  url?: string;
  description?: string | null;
  authorName?: string | null;
  authorBio?: string | null;
  customFields?: Record<string, unknown>;
  postTypeId?: string | null;
  excerpt?: string | null;
  contentHtml?: string;
  featuredImage?: string | null;
  publishedAt?: Date | null;
  categories?: Array<{ name: string; slug: string }>;
};

const builderDynamicSources = new Set<string>([
  "current.title",
  "current.slug",
  "current.url",
  "current.description",
  "current.excerpt",
  "current.content",
  "current.featuredImage",
  "current.publishedAt",
  "current.authorName",
  "current.authorBio",
  "current.categories",
  "custom.field",
]);

function isBuilderDynamicSource(
  source: string,
): source is BuilderDynamicSource {
  return builderDynamicSources.has(source);
}

function resolveDynamicSource(
  source: BuilderDynamicSource,
  fieldName: string | undefined,
  context?: PublicBuilderPostContext,
): unknown {
  if (!context) return undefined;

  switch (source) {
    case "current.title": return context.title;
    case "current.slug": return context.slug;
    case "current.url": return context.url;
    case "current.description": return context.description;
    case "current.excerpt": return context.excerpt;
    case "current.content": return context.contentHtml;
    case "current.featuredImage": return context.featuredImage;
    case "current.publishedAt": return context.publishedAt instanceof Date ? context.publishedAt.toISOString() : context.publishedAt;
    case "current.authorName": return context.authorName;
    case "current.authorBio": return context.authorBio;
    case "current.categories": return context.categories?.map((item) => item.name).filter(Boolean).join(", ");
    case "custom.field": return fieldName ? context.customFields?.[fieldName] : undefined;
  }
}

function resolveDynamicProps(
  node: BuilderNode,
  context?: PublicBuilderPostContext,
): Record<string, unknown> {
  const resolved = { ...node.props };
  if (!context || !node.dynamicBindings) return resolved;

  for (const [property, binding] of Object.entries(node.dynamicBindings)) {
    if (!binding || typeof binding.source !== "string") continue;
    const value = resolveDynamicSource(binding.source, binding.fieldName, context);

    if (value !== undefined && value !== null && value !== "") {
      resolved[property] = value;
    } else if (typeof binding.fallback === "string" && binding.fallback.length > 0) {
      resolved[property] = binding.fallback;
    }
  }

  return resolved;
}

function decodeHtmlEntities(value: string) {
  return value.replace(
    /&(?:amp|lt|gt|quot|#39);|&#(?:\d+|x[\da-f]+);/gi,
    (entity) => {
      const namedEntities: Record<string, string> = {
        "&amp;": "&",
        "&lt;": "<",
        "&gt;": ">",
        "&quot;": '"',
        "&#39;": "'",
      };
      const namedValue = namedEntities[entity.toLowerCase()];
      if (namedValue) return namedValue;

      const codePoint = entity.toLowerCase().startsWith("&#x")
        ? Number.parseInt(entity.slice(3, -1), 16)
        : Number.parseInt(entity.slice(2, -1), 10);
      return codePoint >= 0 && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : entity;
    },
  );
}

function escapeHtmlText(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function resolveInlineDynamicContent(
  html: string,
  context?: PublicBuilderPostContext,
) {
  return html.replace(
    /<span\b([^>]*)>([\s\S]*?)<\/span>/gi,
    (span, attributes: string) => {
      const sourceMatch = attributes.match(
        /\bdata-builder-dynamic="([^"]*)"/i,
      );
      if (!sourceMatch) return span;

      const source = decodeHtmlEntities(sourceMatch[1]);
      if (!isBuilderDynamicSource(source)) return span;

      const fieldMatch = attributes.match(
        /\bdata-builder-field="([^"]*)"/i,
      );
      const fallbackMatch = attributes.match(
        /\bdata-builder-fallback="([^"]*)"/i,
      );
      const value = resolveDynamicSource(
        source,
        fieldMatch ? decodeHtmlEntities(fieldMatch[1]) : undefined,
        context,
      );
      const fallback = fallbackMatch
        ? decodeHtmlEntities(fallbackMatch[1])
        : "";
      const text =
        value !== undefined && value !== null && value !== ""
          ? typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
            ? String(value)
            : ""
          : fallback;

      return escapeHtmlText(text);
    },
  );
}

// PUBLIC_LIST_LAYOUT_V6_2
// PUBLIC_ICON_SOCIAL_GAP_V6_4
// PUBLIC_GAP_CONFLICT_FIX_V7
// PUBLIC_GAP_DISPLAY_CONFLICT_V7_2
// PUBLIC_SOCIAL_ICONS_LAYOUT_BRANDS_V8
// PUBLIC_SOCIAL_ALIGNMENT_CONTAINER_V11
// CONNECT_BUILDER_DYNAMIC_BINDINGS_V1
function renderNode(node: BuilderNode, postContext?: PublicBuilderPostContext, postUrlPrefix = "/blog"): ReactNode {
  if (!node.enabled || node.advanced?.displayCondition === "hidden") return null;

  const props = resolveDynamicProps(node, postContext);
  const style = nodeStyle(node);
  const children = node.children ?? [];
  const className = node.advanced?.cssClasses;
  const common = {
    id: node.advanced?.cssId || undefined,
    className,
    style,
    "data-builder-node-id": node.id,
    ...Object.fromEntries(
      Object.entries(node.advanced?.attributes || {}).filter(
        ([name, value]) =>
          /^[a-zA-Z_:][a-zA-Z0-9_:.-]*$/.test(name) &&
          !/^on/i.test(name) &&
          !["id", "class", "style", "href"].includes(name.toLowerCase()) &&
          typeof value === "string",
      ),
    ),
  };
  const stringProp = (key: string, fallback = "") =>
    typeof props[key] === "string" ? (props[key] as string) : fallback;
  const richTextValue = (value: unknown) =>
    resolveInlineDynamicContent(sanitizeBuilderRichText(value), postContext);
  const richTextProp = (key: string, fallback = "") => richTextValue(stringProp(key, fallback));
  const styleProp = (key: string, fallback: string) =>
    `var(--builder-prop-${key}, ${fallback})`;
  const optionalStyleProp = (key: string, fallback: string) =>
    Object.prototype.hasOwnProperty.call(props, key)
      ? styleProp(key, fallback)
      : undefined;
  const link = (value: unknown) => safeUrl(value) || "#";

  if (["section", "inner-section", "container", "row", "column", "grid", "sidebar"].includes(node.type)) {
    const Tag = layoutTag(node);
    const backgrounds = (["desktop", "tablet", "mobile"] as const).map((device) => ({
      device,
      background: resolveBuilderStyles(node.styles, device).background,
    }));
    const backgroundMedia = backgrounds.filter(
      ({ background }) =>
        (background?.type === "slideshow" && (background.slideshow?.length || 0) > 0) ||
        (background?.type === "video" && Boolean(background.videoUrl))
    );
    const hasBackgroundMedia = backgroundMedia.length > 0;
    return (
      <Tag
        key={node.id}
        {...common}
        style={hasBackgroundMedia
          ? { ...style, position: style.position || "relative", isolation: "isolate" }
          : style}
      >
        {backgroundMedia.map(({ device, background }) =>
          background?.type === "slideshow" ? (
            <BuilderBackgroundSlideshow
              key={`${node.id}-${device}`}
              slides={background.slideshow || []}
              duration={background.slideshowDuration}
              transitionDuration={background.slideshowTransitionDuration}
              device={device}
            />
          ) : (
            <BuilderBackgroundVideo
              key={`${node.id}-${device}`}
              url={background?.videoUrl || ""}
              start={background?.videoStart}
              end={background?.videoEnd}
              loop={background?.videoLoop ?? true}
              muted={background?.videoMute ?? true}
              device={device}
            />
          )
        )}
        <div
          data-builder-layout-children={node.id}
          style={{
            ...layoutChildrenStyle(),
            ...(hasBackgroundMedia ? { position: "relative", zIndex: 1 } : {}),
          }}
        >
          {children.map((child) => (
            <Fragment key={child.id}>{renderNode(child, postContext, postUrlPrefix)}</Fragment>
          ))}
        </div>
      </Tag>
    );
  }
  if (node.type === "post-title") {
    const level = stringProp("htmlTag", "h1");
    const Tag = /^h[1-6]$/.test(level) ? level as "h1" | "h2" | "h3" | "h4" | "h5" | "h6" : "h1";
    return <Tag key={node.id} {...common}>{postContext?.title || stringProp("fallbackText", "Current Post Title")}</Tag>;
  }
  if (node.type === "post-content") {
    const safeContent = sanitizeHtml(postContext?.contentHtml || stringProp("content"), { allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td", "video", "source"], allowedAttributes: { ...sanitizeHtml.defaults.allowedAttributes, "*": ["class", "style"], a: ["href", "target", "rel"], img: ["src", "alt", "title", "width", "height", "loading"], video: ["src", "controls", "width", "height", "poster"], source: ["src", "type"] }, allowedSchemes: ["http", "https", "mailto", "tel"], allowProtocolRelative: false });
    return <div key={node.id} {...common} dangerouslySetInnerHTML={{ __html: safeContent }} />;
  }
  if (node.type === "post-excerpt") {
    const raw = postContext?.excerpt || stringProp("excerpt", "Current post excerpt will appear here.");
    const words = Math.max(1, Math.min(500, Number(props.length || 30)));
    const excerpt = raw.trim().split(/\s+/).slice(0, words).join(" ");
    return <p key={node.id} {...common}>{excerpt}{raw.trim().split(/\s+/).length > words ? "…" : ""}</p>;
  }
  if (node.type === "featured-image") {
    const src = imageUrl(postContext?.featuredImage || props.src || props.image);
    return src ? <img key={node.id} {...common} src={src} alt={stringProp("alt", postContext?.title || "")} style={{ ...style, maxWidth: "100%", width: style.width || "100%", height: style.height || "auto", objectFit: stringProp("objectFit", "cover") as CSSProperties["objectFit"] }} /> : null;
  }
  if (node.type === "post-info") {
    const parts: ReactNode[] = [];
    if (props.showDate !== false && postContext?.publishedAt) parts.push(<time key="date" dateTime={postContext.publishedAt.toISOString()}>{postContext.publishedAt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</time>);
    if (props.showCategories !== false && postContext?.categories?.length) parts.push(<span key="categories">{postContext.categories.map((category) => category.name).join(", ")}</span>);
    return <div key={node.id} {...common} style={{ ...style, display: "var(--builder-style-display, flex)", flexWrap: "var(--builder-style-flex-wrap, wrap)" as CSSProperties["flexWrap"], gap: "var(--builder-style-gap, 10px)" }}>{parts.length ? parts : stringProp("fallbackText", "Post metadata")}</div>;
  }
  if (node.type === "author-box") {
    const authorImage = imageUrl(props.authorImage);
    return <div key={node.id} {...common} style={{ ...style, display: "var(--builder-style-display, flex)", gap: "var(--builder-style-gap, 14px)", alignItems: "var(--builder-style-align-items, center)" }}>{props.showImage !== false && authorImage ? <img src={authorImage} alt={stringProp("authorName", "Author")} style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }} /> : null}<div>{props.showName !== false ? <strong>{stringProp("authorName", "Author")}</strong> : null}{stringProp("authorRole") ? <div>{stringProp("authorRole")}</div> : null}{props.showBio !== false && stringProp("authorBio") ? <div dangerouslySetInnerHTML={{ __html: richTextProp("authorBio") }} /> : null}</div></div>;
  }
  if (node.type === "post-navigation" && postContext) {
    return <PublicPostNavigation key={node.id} postId={postContext.id} postTypeId={postContext.postTypeId} publishedAt={postContext.publishedAt} prefix={postUrlPrefix} showPrevious={props.showPrevious !== false} showNext={props.showNext !== false} previousText={stringProp("previousText", "Previous Post")} nextText={stringProp("nextText", "Next Post")} />;
  }
  if (node.type === "archive-title") return <h1 key={node.id} {...common}>{stringProp("title", "Archive")}</h1>;
  if (node.type === "archive-description") return <div key={node.id} {...common} dangerouslySetInnerHTML={{ __html: richTextProp("description") }} />;
  if (node.type === "pagination") return <nav key={node.id} {...common} aria-label="Pagination"><a href={stringProp("previousUrl", "?page=1")}>{stringProp("previousText", "Previous")}</a><span style={{ margin: "0 12px" }}>{stringProp("currentLabel", "Page")}</span><a href={stringProp("nextUrl", "?page=2")}>{stringProp("nextText", "Next")}</a></nav>;

  if (node.type === "alert") {
    const alertColors = getBuilderAlertColors(props.alertType);
    return <PublicBuilderAlert
      key={node.id}
      id={common.id}
      className={className}
      title={stringProp("title", "Alert heading")}
      message={stringProp("message", "Write your notice here.")}
      messageHtml={richTextProp("message", "Write your notice here.")}
      alertType={stringProp("alertType", "info")}
      dismissible={props.dismissible !== false}
      dismissIcon={stringProp("dismissIcon", "X")}
      alertBackground={optionalStyleProp("alertBackground", alertColors.background)}
      alertBorderColor={optionalStyleProp("alertBorderColor", alertColors.border)}
      alertBorderWidth={optionalStyleProp("alertBorderWidth", "4px")}
      titleColor={optionalStyleProp("titleColor", "")}
      titleFontSize={optionalStyleProp("titleFontSize", "")}
      titleFontWeight={optionalStyleProp("titleFontWeight", "")}
      titleTextShadow={optionalStyleProp("titleTextShadow", "")}
      descriptionColor={optionalStyleProp("descriptionColor", "")}
      descriptionFontSize={optionalStyleProp("descriptionFontSize", "")}
      descriptionFontWeight={optionalStyleProp("descriptionFontWeight", "")}
      descriptionTextShadow={optionalStyleProp("descriptionTextShadow", "")}
      dismissIconSize={styleProp("dismissIconSize", "16px")}
      dismissIconVerticalPosition={styleProp("dismissIconVerticalPosition", "6px")}
      dismissIconHorizontalPosition={styleProp("dismissIconHorizontalPosition", "7px")}
      dismissIconNormalColor={optionalStyleProp("dismissIconNormalColor", "inherit")}
      dismissIconHoverColor={optionalStyleProp("dismissIconHoverColor", "inherit")}
      dismissIconTransitionDuration={styleProp("dismissIconTransitionDuration", "0.2s")}
      style={style}
    />;
  }
  if (node.type === "image-gallery") {
    const rawImages = Array.isArray(props.images) ? props.images : [];
    const images = rawImages.map((item) => {
      const entry = typeof item === "string" ? { url: item } : item as Record<string, unknown>;
      const url = imageUrl(entry.url || entry.src);
      return url ? { url, alt: String(entry.alt || ""), caption: String(entry.caption || "") } : null;
    }).filter((item): item is { url: string; alt: string; caption: string } => item !== null);
    return <PublicBuilderImageGallery
      key={node.id}
      images={images}
      columns={Math.max(1, Math.min(8, Number(props.columns) || 3))}
      gap={String(style.gap || stringProp("gap", "10px"))}
      imageRatio={stringProp("imageRatio", "auto")}
      showCaptions={Boolean(props.caption)}
      lightbox={props.lightbox !== false}
      linkTo={stringProp("linkTo", "none")}
      style={{ ...style, width: style.width || "100%", minWidth: 0 }}
    />;
  }
  if (node.type === "menu-anchor") {
    const anchorId = stringProp("anchorId", "section-anchor").replace(/[^a-zA-Z0-9_-]/g, "-");
    return <span key={node.id} {...common} id={anchorId} aria-hidden="true" style={{ ...style, display: "block", height: 0, minHeight: 0 }} />;
  }
  if (node.type === "read-more") {
    const target = stringProp("target", "_self") === "_blank" ? "_blank" : undefined;
    return <a key={node.id} {...common} href={link(props.url)} target={target} rel={target ? "noopener noreferrer" : undefined}>{stringProp("text", "Read More")}</a>;
  }

  if (node.type === "heading") {
    const level = stringProp("level", "h2");
    const Tag = /^h[1-6]$/.test(level) ? (level as "h1" | "h2" | "h3" | "h4" | "h5" | "h6") : "h2";
    const heading = <Tag {...common}>{text(node)}</Tag>;
    if (props.linkType === "dynamic") {
      return (
        <BuilderDynamicLink key={node.id} destination={props.dynamicLink === "homepage" ? "homepage" : "current-page"}>
          {heading}
        </BuilderDynamicLink>
      );
    }
    return props.link ? (
      <a
        key={node.id}
        href={link(props.link)}
        target={props.linkTarget === "_blank" ? "_blank" : undefined}
        rel={props.linkTarget === "_blank" ? "noopener noreferrer" : undefined}
        style={{ color: "inherit", textDecoration: "none" }}
      >
        {heading}
      </a>
    ) : <Tag key={node.id} {...common}>{text(node)}</Tag>;
  }
  if (node.type === "text") {
    const sanitizedRichText = sanitizeBuilderRichText(stringProp("content"));
    const richText = resolveInlineDynamicContent(sanitizedRichText, postContext);
    const textColumns = Number(props.textColumns);
    const textEditorStyle: BuilderTextInlineStyle = {
      ...style,
      columnCount: Number.isInteger(textColumns) && textColumns > 0 ? textColumns : undefined,
      columnGap: cssLength(props.textColumnGap, "20px"),
      "--builder-text-paragraph-spacing": cssLength(props.paragraphSpacing, "16px"),
      "--builder-text-link-color": stringProp("linkColor", "inherit"),
      "--builder-text-link-hover-color": stringProp("linkHoverColor", stringProp("linkColor", "inherit")),
      "--builder-text-link-transition-duration": cssLength(props.linkHoverTransitionDuration, "0s"),
      "--builder-drop-cap-primary-color": stringProp("dropCapPrimaryColor", "#3984e8"),
      "--builder-drop-cap-secondary-color": stringProp("dropCapSecondaryColor", "#ffffff"),
      "--builder-drop-cap-padding": props.dropCapView === "default"
        ? "0px"
        : cssLength(props.dropCapSize, "5px"),
      "--builder-drop-cap-space": cssLength(props.dropCapSpace, "10px"),
      "--builder-drop-cap-border-radius": cssLength(props.dropCapBorderRadius, "0%"),
      "--builder-drop-cap-border-top": cssLength(props.dropCapBorderTop, "0px"),
      "--builder-drop-cap-border-right": cssLength(props.dropCapBorderRight, "0px"),
      "--builder-drop-cap-border-bottom": cssLength(props.dropCapBorderBottom, "0px"),
      "--builder-drop-cap-border-left": cssLength(props.dropCapBorderLeft, "0px"),
      "--builder-drop-cap-text-shadow": stringProp("dropCapTextShadow", "none"),
      "--builder-drop-cap-font-family": stringProp("dropCapFontFamily", "inherit"),
      "--builder-drop-cap-font-size": cssLength(props.dropCapFontSize, "3.5em"),
      "--builder-drop-cap-font-weight": stringProp("dropCapFontWeight", "700"),
      "--builder-drop-cap-font-style": stringProp("dropCapFontStyle", "normal"),
      "--builder-drop-cap-line-height": stringProp("dropCapLineHeight", "0.8"),
      "--builder-drop-cap-text-transform": stringProp("dropCapTextTransform", "none"),
      "--builder-drop-cap-text-decoration": stringProp("dropCapTextDecoration", "none"),
    };
    return (
      <div
        key={node.id}
        {...common}
        className={`${typeof common.className === "string" ? common.className : ""} builder-text-editor${props.dropCap === true ? " builder-text-editor-drop-cap" : ""}`}
        data-builder-drop-cap-view={props.dropCap === true ? stringProp("dropCapView", "default") : undefined}
        style={textEditorStyle}
        dangerouslySetInnerHTML={{ __html: richText }}
      />
    );
  }
  if (node.type === "button") {
    const target = props.target === "_blank" ? "_blank" : undefined;
    const ButtonIcon = themeIcons[stringProp("iconName")];
    const buttonIconImage = imageUrl(props.iconImage);
    const icon = buttonIconImage ? (
      <img src={buttonIconImage} alt="" width={16} height={16} />
    ) : ButtonIcon ? (
      <ButtonIcon size={16} />
    ) : stringProp("icon") || null;
    const initialIconPosition = stringProp("iconPosition", "before");
    return (
      <a
        key={node.id}
        {...common}
        href={link(props.url)}
        title={stringProp("tooltip") || undefined}
        target={target}
        rel={target ? "noopener noreferrer" : undefined}
        data-builder-button-public-style="v4"
        style={{
          ...style,
          display: "var(--builder-style-display, inline-flex)" as CSSProperties["display"],
          flexDirection: `var(--builder-style-flex-direction, ${initialIconPosition === "after" ? "row-reverse" : "row"})` as CSSProperties["flexDirection"],
          alignItems: "var(--builder-style-align-items, center)" as CSSProperties["alignItems"],
          justifyContent: "var(--builder-style-justify-content, center)" as CSSProperties["justifyContent"],
          gap: styleProp("iconGap", "8px"),
          width: "var(--builder-style-width, fit-content)" as CSSProperties["width"],
          minWidth: "var(--builder-style-min-width, 0px)" as CSSProperties["minWidth"],
          maxWidth: "var(--builder-style-max-width, 100%)" as CSSProperties["maxWidth"],
          height: "var(--builder-style-height, auto)" as CSSProperties["height"],
          boxSizing: "border-box",
          padding: "var(--builder-style-padding, 10px 18px)" as CSSProperties["padding"],
          margin: "var(--builder-style-margin, 0px)" as CSSProperties["margin"],
          borderRadius: "var(--builder-style-border-radius, 5px)" as CSSProperties["borderRadius"],
          borderTopStyle: "var(--builder-style-border-top-style, none)" as CSSProperties["borderTopStyle"],
          borderRightStyle: "var(--builder-style-border-right-style, none)" as CSSProperties["borderRightStyle"],
          borderBottomStyle: "var(--builder-style-border-bottom-style, none)" as CSSProperties["borderBottomStyle"],
          borderLeftStyle: "var(--builder-style-border-left-style, none)" as CSSProperties["borderLeftStyle"],
          borderTopWidth: "var(--builder-style-border-top-width, 0px)" as CSSProperties["borderTopWidth"],
          borderRightWidth: "var(--builder-style-border-right-width, 0px)" as CSSProperties["borderRightWidth"],
          borderBottomWidth: "var(--builder-style-border-bottom-width, 0px)" as CSSProperties["borderBottomWidth"],
          borderLeftWidth: "var(--builder-style-border-left-width, 0px)" as CSSProperties["borderLeftWidth"],
          borderTopColor: "var(--builder-style-border-top-color, transparent)" as CSSProperties["borderTopColor"],
          borderRightColor: "var(--builder-style-border-right-color, transparent)" as CSSProperties["borderRightColor"],
          borderBottomColor: "var(--builder-style-border-bottom-color, transparent)" as CSSProperties["borderBottomColor"],
          borderLeftColor: "var(--builder-style-border-left-color, transparent)" as CSSProperties["borderLeftColor"],
          backgroundColor: "var(--builder-style-background-color, #0c2f55)" as CSSProperties["backgroundColor"],
          backgroundImage: "var(--builder-style-background-image, none)" as CSSProperties["backgroundImage"],
          backgroundPosition: "var(--builder-style-background-position, center)" as CSSProperties["backgroundPosition"],
          backgroundSize: "var(--builder-style-background-size, auto)" as CSSProperties["backgroundSize"],
          backgroundRepeat: "var(--builder-style-background-repeat, repeat)" as CSSProperties["backgroundRepeat"],
          backgroundAttachment: "var(--builder-style-background-attachment, scroll)" as CSSProperties["backgroundAttachment"],
          color: "var(--builder-style-color, #ffffff)" as CSSProperties["color"],
          fontFamily: "var(--builder-style-font-family, inherit)" as CSSProperties["fontFamily"],
          fontSize: "var(--builder-style-font-size, 13px)" as CSSProperties["fontSize"],
          fontWeight: "var(--builder-style-font-weight, 600)" as CSSProperties["fontWeight"],
          lineHeight: "var(--builder-style-line-height, normal)" as CSSProperties["lineHeight"],
          letterSpacing: "var(--builder-style-letter-spacing, normal)" as CSSProperties["letterSpacing"],
          textAlign: "var(--builder-style-text-align, center)" as CSSProperties["textAlign"],
          textTransform: "var(--builder-style-text-transform, none)" as CSSProperties["textTransform"],
          textDecoration: "var(--builder-style-text-decoration, none)" as CSSProperties["textDecoration"],
          boxShadow: "var(--builder-style-box-shadow, none)" as CSSProperties["boxShadow"],
          opacity: "var(--builder-style-opacity, 1)" as CSSProperties["opacity"],
          transform: "var(--builder-style-transform, none)" as CSSProperties["transform"],
          transformOrigin: "var(--builder-style-transform-origin, center center)" as CSSProperties["transformOrigin"],
          transition: "var(--builder-style-transition, background-color .2s ease, color .2s ease, border-color .2s ease, border-radius .2s ease, box-shadow .2s ease, opacity .2s ease, transform .2s ease)" as CSSProperties["transition"],
          whiteSpace: "normal",
          overflowWrap: "anywhere",
        }}
      >
        {icon ? <span data-builder-button-icon="true" style={{ display: "inline-flex", alignItems: "center", flex: "0 0 auto" }}>{icon}</span> : null}
        <span data-builder-button-text="true">{text(node)}</span>
      </a>
    );
  }  if (["image", "featured-image", "site-logo"].includes(node.type)) {
    const src = imageUrl(props.src || props.image);
    if (!src) return null;
    const objectFit = ["contain", "cover", "fill", "none"].includes(String(props.objectFit))
      ? String(props.objectFit) as CSSProperties["objectFit"]
      : "cover";
    const img = <img src={src} alt={stringProp("alt")} title={stringProp("title") || undefined} style={{ ...style, width: style.width || (node.type === "site-logo" ? stringProp("width", "180px") : undefined), height: style.height || (node.type === "site-logo" ? stringProp("height", "auto") : undefined), maxWidth: "100%", objectFit: styleProp("objectFit", String(objectFit || "cover")) as CSSProperties["objectFit"], objectPosition: styleProp("objectPosition", stringProp("objectPosition", "center center")) }} />;
    const target = props.linkTarget === "_blank" ? "_blank" : undefined;
    return <figure key={node.id} {...common} style={{ ...style, margin: style.margin || 0, padding: style.padding || 0, textAlign: styleProp("alignment", stringProp("alignment", "left")) as CSSProperties["textAlign"] }}>{props.link ? <a href={link(props.link)} target={target} rel={target ? "noopener noreferrer" : undefined}>{img}</a> : img}{props.caption ? <figcaption>{stringProp("caption")}</figcaption> : null}</figure>;
  }
  if (node.type === "icon") {
    const Icon = themeIcons[stringProp("iconName")];
    const src = imageUrl(props.iconImage || props.src);
    const symbol = typeof props.symbol === "string" ? props.symbol : "";
    const sizeCss = styleProp("size", cssLength(props.size, "24px"));
    const iconColor = styleProp("iconColor", stringProp("iconColor", stringProp("color", "#0c2f55")));
    const iconView = styleProp("iconView", stringProp("iconView", "default"));
    const iconShape = styleProp("iconShape", stringProp("iconShape", "circle"));
    const iconPadding = styleProp("iconPadding", cssLength(props.iconPadding, "10px"));
    const iconBackground = styleProp("iconBackground", stringProp("iconBackground", "#0c2f55"));
    const iconFrameColor = styleProp("iconFrameColor", stringProp("iconFrameColor", "#0c2f55"));
    const iconFrameWidth = styleProp("iconFrameWidth", cssLength(props.iconFrameWidth, "1px"));
    const hasIconView = iconView === "stacked" || iconView === "framed";
    const iconContainerSize = `calc(${sizeCss} + ${iconPadding} + ${iconPadding})`;
    const iconContainerStyle: CSSProperties = {
      ...style,
      display: style.display || "inline-flex",
      alignItems: style.alignItems || "center",
      justifyContent: style.justifyContent || "center",
      boxSizing: "border-box",
      width: style.width || (hasIconView ? iconContainerSize : undefined),
      height: style.height || (hasIconView ? iconContainerSize : undefined),
      padding: hasIconView ? 0 : style.padding,
      borderRadius: hasIconView ? (iconShape === "circle" ? "50%" : "0px") : style.borderRadius,
      background: iconView === "stacked" ? iconBackground : style.background,
      border: iconView === "framed" ? `${iconFrameWidth} solid ${iconFrameColor}` : style.border,
      fontSize: style.fontSize || sizeCss,
      color: style.color || iconColor,
    };
    const iconContent: ReactNode = !src && !Icon && !symbol ? null : (
      <span key={node.id} {...common} style={iconContainerStyle}>
        {src ? <img src={src} alt={stringProp("alt")} style={{ width: sizeCss, height: sizeCss, objectFit: "contain" }} /> : Icon ? <Icon size={24} style={{ width: sizeCss, height: sizeCss, color: "currentColor" }} strokeWidth={Number(props.strokeWidth || 2)} /> : symbol}
      </span>
    );
    if (!iconContent) return null;
    const iconLink = String(props.link || props.url || "").trim();
    const href = iconLink ? link(iconLink) : "";
    const target = props.linkTarget === "_blank" ? "_blank" : undefined;
    return href ? <a key={`${node.id}-link`} href={href} target={target} rel={target ? "noopener noreferrer" : undefined} aria-label={stringProp("alt", stringProp("iconName", "Icon link"))} style={{ display: "inline-flex", color: "inherit", textDecoration: "none" }}>{iconContent}</a> : iconContent;
  }
  if (node.type === "icon-box") {
    const position = stringProp("iconPosition", "top");
    const Icon = themeIcons[stringProp("iconName")];
    const iconSrc = imageUrl(props.iconImage);
    const responsiveIconSize = styleProp("iconSize", cssLength(props.iconSize, "40px"));
    const responsiveIconColor = styleProp("iconColor", stringProp("iconColor", "#3984e8"));
    const symbol = typeof props.symbol === "string" ? props.symbol : "";
    const hasIcon = Boolean(iconSrc || Icon || symbol);
    const icon = !hasIcon ? null : iconSrc ? <img src={iconSrc} alt="" style={{ width: responsiveIconSize, height: responsiveIconSize, objectFit: "contain" }} /> : Icon ? <Icon size={40} style={{ width: responsiveIconSize, height: responsiveIconSize, color: "currentColor" }} /> : <span style={{ fontSize: responsiveIconSize, color: "currentColor" }}>{symbol}</span>;
    const titleTagValue = stringProp("titleTag", "h3");
    const TitleTag = (["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].includes(titleTagValue)
      ? titleTagValue
      : "h3") as "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "p";
    const title = <TitleTag data-builder-icon-box-title="true">{stringProp("title", "Feature Title")}</TitleTag>;
    const titleLink = props.linkType === "dynamic" ? (
      <BuilderDynamicLink destination={props.dynamicLink === "homepage" ? "homepage" : "current-page"}>{title}</BuilderDynamicLink>
    ) : props.link ? (
      <a href={link(props.link)} target={props.linkTarget === "_blank" ? "_blank" : undefined} rel={props.linkTarget === "_blank" ? "noopener noreferrer" : undefined} style={{ color: "inherit", textDecoration: "none" }}>{title}</a>
    ) : title;
    const content = <div style={{ textAlign: stringProp("contentAlignment", "center") as CSSProperties["textAlign"] }}>
      {titleLink}
      <div data-builder-icon-box-description="true" dangerouslySetInnerHTML={{ __html: richTextProp("description") }} />
    </div>;
    return <div key={node.id} {...common} style={{ ...style, color: `var(--builder-style-color, ${responsiveIconColor})`, display: style.display || "var(--builder-style-display, flex)", flexDirection: (style.flexDirection || `var(--builder-style-flex-direction, ${position === "left" ? "row" : position === "right" ? "row-reverse" : position === "bottom" ? "column-reverse" : "column"})`) as CSSProperties["flexDirection"], alignItems: style.alignItems || "var(--builder-style-align-items, center)", justifyContent: style.justifyContent || "var(--builder-style-justify-content, flex-start)", flexWrap: (style.flexWrap || "var(--builder-style-flex-wrap, nowrap)") as CSSProperties["flexWrap"], gap: style.gap || styleProp("gap", cssLength(props.gap, "12px")) }}>{icon}{content}</div>;
  }
  if (node.type === "icon-list") {
    const items = Array.isArray(props.items) ? props.items : [];
    const iconSizeCss = styleProp("iconSize", cssLength(props.iconSize, "16px"));
    const listLayout = stringProp("layout", "list");
    const listGap = styleProp("itemSpacing", stringProp("itemSpacing", styleProp("gap", stringProp("gap", "12px"))));
    const listColumns = Math.max(1, Math.min(6, Number(props.columns || 2)));
    const alignment = stringProp("listAlignment", "left");
    const align = alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start";
    const listStyle: CSSProperties = {
      ...style,
      listStyle: "none",
      padding: 0,
      margin: 0,
      display: listLayout === "grid" ? "grid" : "flex",
      flexDirection: (listLayout === "inline" ? "row" : "column") as CSSProperties["flexDirection"],
      flexWrap: `var(--builder-style-flex-wrap, ${listLayout === "inline" ? "wrap" : "nowrap"})` as CSSProperties["flexWrap"],
      gridTemplateColumns: `var(--builder-style-grid-template-columns, ${listLayout === "grid" ? `repeat(var(--builder-prop-columns, ${listColumns}), minmax(0, 1fr))` : "none"})`,
      alignItems: listLayout === "inline" ? "center" : `var(--builder-prop-list-align, ${align})` as CSSProperties["alignItems"],
      justifyContent: listLayout === "inline" ? `var(--builder-prop-list-justify, ${align})` as CSSProperties["justifyContent"] : "flex-start",
      justifyItems: listLayout === "grid" ? `var(--builder-prop-list-justify-items, ${alignment === "center" ? "center" : alignment === "right" ? "end" : "start"})` : undefined,
      gap: listGap,
      rowGap: listGap,
      columnGap: listGap,
    };

    return (
      <ul key={node.id} {...common} style={listStyle}>
        {items.map((raw, index) => {
          if (!raw || typeof raw !== "object") return null;
          const item = raw as Record<string, unknown>;
          const iconName = typeof item.iconName === "string" ? item.iconName : "Check";
          const Icon = iconName ? themeIcons[iconName] : null;
          const iconSrc = imageUrl(item.iconImage);
          const hasItemIcon = Boolean(iconSrc || Icon);
          const iconColor = styleProp("iconColor", stringProp("iconColor", "#3984e8"));
          const iconGap = styleProp("iconGap", stringProp("iconGap", "9px"));
          const itemText = String(item.text || item.label || `List item ${index + 1}`);
          const content = (
            <>
              {hasItemIcon ? (
                <span style={{ display: "inline-flex", alignItems: "center", flex: "0 0 auto", color: iconColor }}>
                  {iconSrc ? <img src={iconSrc} alt="" style={{ width: iconSizeCss, height: iconSizeCss, objectFit: "contain" }} /> : Icon ? <Icon size={16} style={{ width: iconSizeCss, height: iconSizeCss, color: iconColor }} /> : null}
                </span>
              ) : null}
              <span>{itemText}</span>
            </>
          );
          const isDynamic = item.linkType === "dynamic";
          const dynamicDestination = item.dynamicLink === "homepage" ? "homepage" : "current-page";
          const href = safeUrl(item.url);
          const target = item.linkTarget === "_blank" ? "_blank" : undefined;
          const itemContent = isDynamic ? (
            <BuilderDynamicLink destination={dynamicDestination}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: iconGap, color: `var(--builder-prop-icon-list-hover-color, ${styleProp("linkColor", "inherit")})`, textDecoration: "none" }}>{content}</span>
            </BuilderDynamicLink>
          ) : href && href !== "#" ? (
            <a href={href} target={target} rel={target ? "noopener noreferrer" : undefined} style={{ display: "inline-flex", alignItems: "center", gap: iconGap, color: `var(--builder-prop-icon-list-hover-color, ${styleProp("linkColor", "inherit")})`, textDecoration: "none" }}>{content}</a>
          ) : (
            <span style={{ display: "inline-flex", alignItems: "center", gap: iconGap }}>{content}</span>
          );
          return (
            <li
              key={String(item.id || index)}
              style={{
                display: "flex",
                alignItems: "center",
                minWidth: 0,
                gap: iconGap,
                color: `var(--builder-prop-icon-list-hover-color, ${styleProp("textColor", "inherit")})`,
                borderBottom: `var(--builder-prop-divider-border, ${props.divider ? `1px solid ${styleProp("dividerColor", "#e2e8f0")}` : "none"})`,
                paddingBottom: `var(--builder-prop-divider-padding, ${props.divider ? "8px" : "0px"})`,
              }}
            >
              {itemContent}
            </li>
          );
        })}
      </ul>
    );
  }
  if (node.type === "image-box") {
    const src = imageUrl(props.image || props.src);
    const position = stringProp("imagePosition", "top");
    const img = src ? (
      <img
        data-builder-image-box-image="true"
        src={src}
        alt={stringProp("alt")}
        title={stringProp("title") || undefined}
        style={{
          maxWidth: "100%",
          objectFit: styleProp("objectFit", ["contain", "cover", "fill", "none"].includes(String(props.objectFit))
            ? String(props.objectFit)
            : "cover") as CSSProperties["objectFit"],
        }}
      />
    ) : null;
    const titleTagValue = stringProp("titleTag", "h3");
    const TitleTag = (["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].includes(titleTagValue)
      ? titleTagValue
      : "h3") as "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "p";
    const title = <TitleTag data-builder-image-box-title="true">{stringProp("title")}</TitleTag>;
    const dynamicLink = props.linkType === "dynamic";
    const target = props.linkTarget === "_blank" ? "_blank" : undefined;
    const linkElement = (children: ReactNode) => dynamicLink ? (
      <BuilderDynamicLink destination={props.dynamicLink === "homepage" ? "homepage" : "current-page"}>{children}</BuilderDynamicLink>
    ) : props.link ? (
      <a href={link(props.link)} target={target} rel={target ? "noopener noreferrer" : undefined} style={{ color: "inherit", textDecoration: "none" }}>{children}</a>
    ) : children;
    return <div key={node.id} {...common} style={{ ...style, display: style.display || "flex", flexDirection: style.flexDirection || (position === "left" ? "row" : position === "right" ? "row-reverse" : position === "bottom" ? "column-reverse" : "column"), alignItems: style.alignItems || "center", justifyContent: style.justifyContent || "flex-start", flexWrap: style.flexWrap || "nowrap", gap: style.gap || "12px" }}>
      <div style={{
        width: position === "top" || position === "bottom" ? "100%" : undefined,
        textAlign: "var(--builder-prop-image-box-image-alignment, center)" as CSSProperties["textAlign"],
        alignSelf: position === "top" || position === "bottom" ? "stretch" : "var(--builder-prop-image-box-image-align-self, center)",
      }}>
        {img ? linkElement(img) : null}
      </div>
      <div style={{
        width: position === "top" || position === "bottom" ? "100%" : undefined,
        flex: position === "left" || position === "right" ? "1 1 0%" : undefined,
        minWidth: 0,
        textAlign: "var(--builder-prop-image-box-content-alignment, center)" as CSSProperties["textAlign"],
      }}>
        {linkElement(title)}
        <div data-builder-image-box-description="true" dangerouslySetInnerHTML={{ __html: richTextProp("description") }} />
        {props.caption ? <small>{stringProp("caption")}</small> : null}
      </div>
    </div>;
  }
  if (node.type === "divider") {
    return (
      <BuilderDivider
        key={node.id}
        {...common}
        width={styleProp("width", stringProp("width", "100%"))}
        align={styleProp("align", stringProp("align", "center"))}
        lineStyle={stringProp("style", "solid")}
        weight={styleProp("weight", stringProp("weight", stringProp("thickness", "1px")))}
        color={styleProp("color", stringProp("color", "#e2e8f0"))}
        gap={styleProp("gap", stringProp("gap", "15px"))}
        look={stringProp("look", "line")}
        text={stringProp("text", "Divider")}
        htmlTag={stringProp("htmlTag", "span")}
        textAlign={stringProp("textAlign", "center")}
        iconName={stringProp("iconName", "Star")}
        textSpacing={styleProp("textSpacing", stringProp("textSpacing", "12px"))}
        textFontFamily={styleProp("textFontFamily", stringProp("textFontFamily", ""))}
        textFontSize={styleProp("textFontSize", stringProp("textFontSize", ""))}
        textFontWeight={styleProp("textFontWeight", stringProp("textFontWeight", ""))}
        textFontStyle={stringProp("textFontStyle", "normal")}
        textLineHeight={styleProp("textLineHeight", stringProp("textLineHeight", ""))}
        textLetterSpacing={styleProp("textLetterSpacing", stringProp("textLetterSpacing", ""))}
        textTransform={stringProp("textTransform", "none")}
        textDecoration={stringProp("textDecoration", "none")}
        textStrokeWidth={styleProp("textStrokeWidth", stringProp("textStrokeWidth", "0px"))}
        textStrokeColor={styleProp("textStrokeColor", stringProp("textStrokeColor", "#334155"))}
        textShadow={styleProp("textShadow", stringProp("textShadow", ""))}
        iconView={stringProp("iconView", "default")}
        iconSize={styleProp("iconSize", stringProp("iconSize", "16px"))}
        iconPadding={styleProp("iconPadding", stringProp("iconPadding", "0px"))}
        iconPrimaryColor={styleProp("iconPrimaryColor", stringProp("iconPrimaryColor", "#334155"))}
        iconSecondaryColor={styleProp("iconSecondaryColor", stringProp("iconSecondaryColor", "#ffffff"))}
        iconAlign={stringProp("iconAlign", "center")}
        iconSpacing={styleProp("iconSpacing", stringProp("iconSpacing", "12px"))}
        iconRotate={styleProp("iconRotate", stringProp("iconRotate", "0deg"))}
        iconBorderWidth={styleProp("iconBorderWidth", stringProp("iconBorderWidth", "0px"))}
        iconBorderRadius={styleProp("iconBorderRadius", stringProp("iconBorderRadius", "0px"))}
      />
    );
  }
  if (node.type === "spacer") return <div key={node.id} {...common} style={{ ...style, minHeight: style.minHeight || style.height || stringProp("height", "40px") }} aria-hidden="true" />;
  if (node.type === "video") {
    return (
      <BuilderVideoPlayer
        key={node.id}
        id={node.advanced?.cssId || undefined}
        className={className}
        nodeId={node.id}
        source={stringProp("source", "auto")}
        url={stringProp("url")}
        poster={stringProp("poster")}
        startTime={props.startTime as number | string | undefined}
        endTime={props.endTime as number | string | undefined}
        autoplay={Boolean(props.autoplay)}
        playOnMobile={Boolean(props.playOnMobile)}
        muted={Boolean(props.muted)}
        loop={Boolean(props.loop)}
        controls={props.controls !== false}
        captions={Boolean(props.captions)}
        captionsUrl={stringProp("captionsUrl")}
        captionsLanguage={stringProp("captionsLanguage", "en")}
        captionsLabel={stringProp("captionsLabel", "Captions")}
        privacyMode={Boolean(props.privacyMode)}
        lazyLoad={props.lazyLoad !== false}
        suggestedVideos={stringProp("suggestedVideos", "any")}
        modestBranding={Boolean(props.modestBranding)}
        showTitle={props.showTitle !== false}
        showPortrait={props.showPortrait !== false}
        showByline={props.showByline !== false}
        showInfo={props.showInfo !== false}
        showLogo={props.showLogo !== false}
        controlsColor={stringProp("controlsColor")}
        downloadButton={props.downloadButton !== false}
        preload={stringProp("preload", "metadata")}
        imageOverlay={Boolean(props.imageOverlay)}
        playIcon={props.playIcon !== false}
        lightbox={Boolean(props.lightbox)}
        aspectRatio={stringProp("aspectRatio", "16:9")}
        objectFit={stringProp("objectFit", "cover")}
        overlayOpacity={props.overlayOpacity as number | string | undefined}
        overlayColor={stringProp("overlayColor", "#000000")}
        playIconColor={stringProp("playIconColor", "#ffffff")}
        playIconSize={props.playIconSize as number | string | undefined}
        buttonStyle={String(props.buttonStyle || "icon")}
        playIconName={String(props.playIconName || "Play")}
        playButtonText={String(props.playButtonText || "Play Video")}
        activeGlow={props.activeGlow !== false}
        glowAnimationType={String(props.glowAnimationType || "ripple")}
        style={style}
      />
    );
  }
  if (node.type === "audio") {
    const src = safeUrl(props.url, true);
    return src ? (
      <audio
        key={node.id}
        {...common}
        src={src}
        controls={props.controls !== false}
        autoPlay={Boolean(props.autoplay)}
        loop={Boolean(props.loop)}
        preload={( ["auto", "metadata", "none"].includes(String(props.preload)) ? props.preload : "metadata") as "auto" | "metadata" | "none"}
        style={{ ...style, width: style.width || "100%" }}
      />
    ) : null;
  }
  if (node.type === "menu") {
    const items = Array.isArray(props.items) ? props.items : [];
    return (
      <PublicNavigationMenu
        key={node.id}
        items={items as PublicNavigationMenuItem[]}
        style={{ ...style, width: "var(--builder-style-width, 100%)" as CSSProperties["width"] }}
        nodeId={node.id}
        id={typeof node.advanced?.cssId === "string" ? node.advanced.cssId : undefined}
        className={className}
        orientation={stringProp("orientation", "horizontal")}
        alignment={stringProp("alignment", "left")}
        alignmentResponsive={(() => {
          const responsive = props.__responsive && typeof props.__responsive === "object"
            ? props.__responsive as Record<string, Record<string, unknown>>
            : {};
          return {
            tablet: typeof responsive.tablet?.alignment === "string" ? responsive.tablet.alignment : undefined,
            mobile: typeof responsive.mobile?.alignment === "string" ? responsive.mobile.alignment : undefined,
          };
        })()}
        responsiveSettings={(() => {
          const responsive = props.__responsive && typeof props.__responsive === "object"
            ? props.__responsive as Record<string, Record<string, unknown>>
            : {};
          return { tablet: responsive.tablet, mobile: responsive.mobile };
        })()}
        mobileToggle={props.mobileToggle !== false}
        mobileBreakpoint={Number(props.mobileBreakpoint || 1024)}
        mobileLayout={stringProp("mobileLayout", "slide-in")}
        mobilePosition={stringProp("mobilePosition", "right")}
        mobileWidth={styleProp("mobileWidth", cssLength(props.mobileWidth, "320px"))}
        openIcon={stringProp("openIcon", "Menu")}
        closeIcon={stringProp("closeIcon", "X")}
        iconSize={styleProp("mobileIconSize", cssLength(props.mobileIconSize, "24px"))}
        itemPadding={stringProp("itemPadding")}
        itemIconName={stringProp("itemIconName")}
        iconColor={styleProp("iconColor", stringProp("iconColor", "#0c2f55"))}
        menuId={stringProp("menuId")}
        menuLocation={stringProp("menuLocation", "HEADER")}
        menuItemStyles={props.menuItemStyles as import("./PublicNavigationMenu").ResponsiveMenuItemStyles}
        submenuItemStyles={props.submenuItemStyles as import("./PublicNavigationMenu").ResponsiveMenuItemStyles}
        mobilePanelBackground={stringProp("mobilePanelBackground", "#ffffff")}
        mobilePanelBackgroundType={stringProp("mobilePanelBackgroundType", props.mobilePanelGradient && typeof props.mobilePanelGradient === "object" ? "gradient" : "classic")}
        mobilePanelGradient={props.mobilePanelGradient && typeof props.mobilePanelGradient === "object" ? props.mobilePanelGradient as { angle?: number; color1?: string; color2?: string } : undefined}
        mobilePanelColor={stringProp("mobilePanelColor", "#1f2937")}
        mobilePanelIconColor={stringProp("mobilePanelIconColor", "#1f2937")}
        mobileOverlayColor={stringProp("mobileOverlayColor", "rgba(15, 23, 42, 0.48)")}
        toggleHoverIconColor={stringProp("toggleHoverIconColor", "#3984e8")}
        toggleBackgroundColor={stringProp("toggleBackgroundColor", "transparent")}
        toggleHoverBackgroundColor={stringProp("toggleHoverBackgroundColor", "transparent")}
        closeIconColor={stringProp("closeIconColor", "#0c2f55")}
        closeIconHoverColor={stringProp("closeIconHoverColor", "#3984e8")}
        mobileLogo={stringProp("mobileLogo")}
        mobileLogoAlt={stringProp("mobileLogoAlt", "Site logo")}
        mobileLogoLinkType={stringProp("mobileLogoLinkType", "homepage")}
        mobileLogoLink={stringProp("mobileLogoLink", "/")}
        dropdownOpenAs={stringProp("dropdownOpenAs", "hover")}
        submenuIndicator={stringProp("submenuIndicator", "ChevronDown")}
        submenuClickArea={stringProp("submenuClickArea", "icon")}
        closeOnAnchorClick={props.closeOnAnchorClick !== false}
        onePage={Boolean(props.onePage)}
      />
    );
  }
  if (node.type === "site-title") {
    const title = <strong>{text(node)}</strong>;
    return props.link ? <a key={node.id} {...common} href={link(props.link)} style={{ ...style, color: "inherit" }}>{title}</a> : <strong key={node.id} {...common}>{text(node)}</strong>;
  }
  if (node.type === "breadcrumbs") return <nav key={node.id} {...common}>{props.showHome !== false ? <Link href="/">Home</Link> : null} {stringProp("separator", "/")} {text(node)}</nav>;
  if (node.type === "search-form") {
    return (
      <form
        key={node.id}
        {...common}
        action="/search"
        style={{
          ...style,
          display: style.display || "flex",
          flexDirection: style.flexDirection || "row",
          alignItems: style.alignItems || "center",
          justifyContent: style.justifyContent || "flex-start",
          flexWrap: style.flexWrap || "nowrap",
          width: style.width || "100%",
          maxWidth: style.maxWidth || "100%",
          minWidth: 0,
          gap: style.gap || "8px",
          boxSizing: "border-box",
        }}
      >
        <input
          name="q"
          placeholder={stringProp("placeholder", "Search...")}
          style={{
            flex: "1 1 0%",
            width: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            padding: "8px 10px",
            border: "1px solid #cbd5e1",
            borderRadius: 5,
          }}
        />
        {props.showButton !== false ? (
          <button
            type="submit"
            style={{
              flex: "0 0 auto",
              padding: "8px 12px",
              border: "1px solid #0c2f55",
              borderRadius: 5,
              background: "#0c2f55",
              color: "#fff",
            }}
          >
            {stringProp("buttonText", "Search")}
          </button>
        ) : null}
      </form>
    );
  }
  if (node.type === "accordion") {
    const items = Array.isArray(props.items) ? props.items : [];
    const itemGap = styleProp("itemSpacing", stringProp("itemSpacing", "8px"));
    const itemRadius = styleProp("itemRadius", stringProp("itemRadius", "6px"));
    const headerPadding = styleProp("headerPadding", stringProp("headerPadding", "12px 14px"));
    const contentPadding = styleProp("contentPadding", stringProp("contentPadding", "12px 14px"));
    const dividerColor = styleProp("dividerColor", stringProp("dividerColor", "#e2e8f0"));
    const itemIconSize = styleProp("itemIconSize", stringProp("itemIconSize", "16px"));
    const itemIconColor = styleProp("itemIconColor", stringProp("itemIconColor", "#3984e8"));
    return (
      <div key={node.id} {...common} style={{ ...style, display: "flex", flexDirection: "column", gap: itemGap, minWidth: 0 }}>
        {items.map((raw, index) => {
          if (!raw || typeof raw !== "object") return null;
          const entry = raw as Record<string, unknown>;
          const iconName = typeof entry.iconName === "string" ? entry.iconName : "";
          const Icon = iconName ? themeIcons[iconName] : null;
          const iconSrc = imageUrl(entry.iconImage);
          return (
            <details key={String(entry.id || index)} name={`connect-builder-public-accordion-${node.id}`} open={Boolean(props.firstOpen) && index === 0} style={{ border: `1px solid ${dividerColor}`, borderRadius: itemRadius, overflow: "hidden", background: styleProp("titleBackground", stringProp("titleBackground", "#f8fafc")) }}>
              <summary style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: headerPadding, cursor: "pointer", listStyle: "none", fontWeight: 600, color: styleProp("titleColor", stringProp("titleColor", "#0c2f55")) }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                  {iconSrc ? <img src={iconSrc} alt="" style={{ width: itemIconSize, height: itemIconSize, objectFit: "contain" }} /> : Icon ? <Icon size={16} style={{ width: itemIconSize, height: itemIconSize, color: itemIconColor, flex: "0 0 auto" }} /> : null}
                  <span>{String(entry.title || `Item ${index + 1}`)}</span>
                </span>
                <span aria-hidden="true" style={{ flex: "0 0 auto", fontSize: 18, lineHeight: 1 }}>âŒ„</span>
              </summary>
              <div style={{ padding: contentPadding, color: styleProp("contentColor", stringProp("contentColor", "#334155")), background: styleProp("contentBackground", stringProp("contentBackground", "#ffffff")), borderTop: `1px solid ${dividerColor}` }} dangerouslySetInnerHTML={{ __html: richTextValue(entry.content || "") }} />
            </details>
          );
        })}
      </div>
    );
  }  if (node.type === "tabs") {
    const items = Array.isArray(props.tabs) ? props.tabs : [];
    const tabAlignment = stringProp("tabAlignment", "left");
    const tabJustify = tabAlignment === "center" ? "center" : tabAlignment === "right" ? "flex-end" : "flex-start";
    return (
      <div key={node.id} {...common}>
        <PublicBuilderTabs
          items={items.map((raw) => { const item = raw && typeof raw === "object" ? raw as Record<string, unknown> : {}; return { id: typeof item.id === "string" ? item.id : undefined, title: typeof item.title === "string" ? item.title : undefined, content: richTextValue(item.content || ""), iconName: typeof item.iconName === "string" ? item.iconName : undefined, iconImage: typeof item.iconImage === "string" ? item.iconImage : undefined }; })}
          style={{ width: "100%", minWidth: 0 }}
          normalColor={styleProp("tabNormalColor", stringProp("tabNormalColor", "#334155"))}
          normalBackground={styleProp("tabNormalBackground", stringProp("tabNormalBackground", "#f1f5f9"))}
          hoverColor={styleProp("tabHoverColor", stringProp("tabHoverColor", "#0c2f55"))}
          hoverBackground={styleProp("tabHoverBackground", stringProp("tabHoverBackground", "#e2e8f0"))}
          activeColor={styleProp("tabActiveColor", stringProp("tabActiveColor", "#ffffff"))}
          activeBackground={styleProp("tabActiveBackground", stringProp("tabActiveBackground", "#0c2f55"))}
          gap={styleProp("tabGap", stringProp("tabGap", "6px"))}
          alignment={styleProp("tab-justify", tabJustify)}
          radius={styleProp("tabRadius", stringProp("tabRadius", "6px"))}
          tabPadding={styleProp("tabPadding", stringProp("tabPadding", "9px 14px"))}
          contentColor={styleProp("tabContentColor", stringProp("tabContentColor", "#334155"))}
          contentBackground={styleProp("tabContentBackground", stringProp("tabContentBackground", "#ffffff"))}
          contentPadding={styleProp("tabContentPadding", stringProp("tabContentPadding", "14px"))}
          dividerColor={styleProp("tabDividerColor", stringProp("tabDividerColor", "#e2e8f0"))}
          iconSize={styleProp("tabIconSize", stringProp("tabIconSize", "15px"))}
          iconColor={styleProp("tabIconColor", stringProp("tabIconColor", "#334155"))}
        />
      </div>
    );
  }  if (node.type === "toggle") return <details key={node.id} {...common} open={Boolean(props.open)}><summary>{stringProp("title", "Toggle")}</summary><div dangerouslySetInnerHTML={{ __html: richTextProp("content") }} /></details>;
  if (node.type === "counter") {
    const showSeparator =
      props.thousandSeparator !== false &&
      props.thousandSeparator !== "no" &&
      props.thousandSeparator !== "false";
    return (
      <div key={node.id} {...common}>
        <PublicBuilderCounter
          start={Number(props.start ?? 0)}
          end={Number(props.end ?? 100)}
          duration={Number(props.duration ?? 2000)}
          prefix={stringProp("prefix")}
          suffix={stringProp("suffix")}
          title={stringProp("title")}
          titleTag={stringProp("titleTag", "div")}
          thousandSeparator={showSeparator}
          thousandSeparatorChar={stringProp("thousandSeparatorChar")}
          numberColor={styleProp("numberColor", stringProp("numberColor"))}
          titleColor={styleProp("titleColor", stringProp("titleColor"))}
          numberFontSize={styleProp("numberFontSize", stringProp("numberFontSize", "28px"))}
          titleFontSize={styleProp("titleFontSize", stringProp("titleFontSize", "16px"))}
          numberFontWeight={styleProp("numberFontWeight", stringProp("numberFontWeight", "700"))}
          titleFontWeight={styleProp("titleFontWeight", stringProp("titleFontWeight", "400"))}
          style={{ width: "100%" }}
        />
      </div>
    );
  }
  if (node.type === "progress") {
    const percent = Math.max(0, Math.min(100, Number(props.percentage || 0)));
    const ProgressTitle = (["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"] as const)
      .find((tag) => tag === props.titleTag) || "span";
    const showPercentage = props.displayPercentage !== false;
    const progressColor = styleProp("barColor", stringProp("barColor", getBuilderProgressColor(props.progressType)));
    return (
      <div key={node.id} {...common}>
        {props.titleDisplay !== false ? (
          <ProgressTitle style={{ color: styleProp("titleColor", stringProp("titleColor", "#0c2f55")) }}>
            {stringProp("title", "Progress")}
          </ProgressTitle>
        ) : null}
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          style={{
            height: styleProp("barHeight", stringProp("barHeight", "9px")),
            borderRadius: styleProp("barBorderRadius", stringProp("barBorderRadius", "20px")),
            background: styleProp("barBackgroundColor", stringProp("barBackgroundColor", "#e2e8f0")),
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${percent}%`,
              background: progressColor,
              color: styleProp("percentageColor", stringProp("percentageColor", "#ffffff")),
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              overflow: "hidden",
              whiteSpace: "nowrap",
            }}
          >
            <span>{stringProp("innerText")}</span>
            {showPercentage ? <span>{percent}%</span> : null}
          </div>
        </div>
      </div>
    );
  }
  if (node.type === "rating" || node.type === "star-rating") {
    const maximum = Math.max(1, Math.min(10, Math.round(Number(props.maxRating || 5))));
    const rating = Math.max(0, Math.min(maximum, Number(props.rating || 0)));
    const isRatingWidget = node.type === "rating";
    const starColor = isRatingWidget
      ? styleProp("iconColor", stringProp("iconColor", "#f5a623"))
      : stringProp("starColor", "#f59e0b");
    const emptyColor = isRatingWidget
      ? styleProp("iconUnmarkedColor", stringProp("iconUnmarkedColor", "#d3d3d3"))
      : stringProp("emptyColor", "#dbe3ed");
    const starSize = isRatingWidget
      ? styleProp("iconSize", cssLength(props.iconSize, "16px"))
      : styleProp("starSize", stringProp("starSize", "20px"));
    const icon = isRatingWidget && props.ratingIcon === "heart" ? "♥" : "★";
    const alignment = isRatingWidget ? stringProp("iconAlignment", "left") : "left";
    const justifyContent = alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start";
    const iconGap = isRatingWidget ? styleProp("iconGap", cssLength(props.iconGap, "0px")) : "2px";
    return <div key={node.id} {...common} style={{ ...style, display: "inline-flex", alignItems: "center", justifyContent, gap: iconGap, lineHeight: 1, fontSize: starSize, color: starColor }}>{Array.from({ length: maximum }, (_, index) => {
      const fill = Math.max(0, Math.min(1, rating - index)) * 100;
      return <span key={`${node.id}-star-${index}`} style={{ background: `linear-gradient(90deg, ${starColor} ${fill}%, ${emptyColor} ${fill}%)`, backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent" }}>{icon}</span>;
    })}{props.showValue ? <small style={{ marginLeft: 6, fontSize: 12, color: style.color || "#64748b" }}>{rating.toFixed(1)} / {maximum}</small> : null}</div>;
  }
  if (node.type === "testimonial") return <blockquote key={node.id} {...common}><div dangerouslySetInnerHTML={{ __html: richTextProp("quote") }} /><strong>{stringProp("name")}</strong><small>{stringProp("role")}</small></blockquote>;
  if (node.type === "flip-box") return <details key={node.id} {...common} style={{ ...style, border: "1px solid #e2e8f0", borderRadius: 10, padding: 18 }}><summary style={{ cursor: "pointer", listStyle: "none" }}><h3>{stringProp("frontTitle", "Front Title")}</h3><div dangerouslySetInnerHTML={{ __html: richTextProp("frontDescription") }} /><span>{stringProp("flipHint", "Click to view more")}</span></summary><div style={{ paddingTop: 14 }}><h3>{stringProp("backTitle", "Back Title")}</h3><div dangerouslySetInnerHTML={{ __html: richTextProp("backDescription") }} />{stringProp("backButtonUrl") ? <a href={link(props.backButtonUrl)}>{stringProp("backButtonText", "Learn More")}</a> : null}</div></details>;
  if (node.type === "countdown") return <div key={node.id} {...common}><PublicCountdownWidget date={stringProp("date")} showDays={props.showDays !== false} showHours={props.showHours !== false} showMinutes={props.showMinutes !== false} showSeconds={props.showSeconds !== false} expiredText={stringProp("expiredText", "The offer has ended.")} numberColor={styleProp("numberColor", stringProp("numberColor", "#ffffff"))} labelColor={styleProp("labelColor", stringProp("labelColor", "#ffffff"))} boxBackground={styleProp("boxBackground", stringProp("boxBackground", "#0c2f55"))} boxRadius={styleProp("boxRadius", stringProp("boxRadius", "8px"))} style={{ width: "100%", minWidth: 0 }} /></div>;
  if (node.type === "animated-headline") return <div key={node.id} {...common}><PublicAnimatedHeadline beforeText={stringProp("beforeText")} animatedText={Array.isArray(props.animatedText) ? props.animatedText.filter((item): item is string => typeof item === "string") : []} afterText={stringProp("afterText")} animation={stringProp("animation", "typing")} interval={Number(props.interval || 2400)} style={{ width: "100%", minWidth: 0 }} /></div>;
  if (node.type === "share-buttons") return <div key={node.id} {...common}><PublicShareButtons networks={Array.isArray(props.networks) ? props.networks.filter((item): item is string => typeof item === "string") : undefined} showLabels={Boolean(props.showLabels)} buttonSize={Number(props.buttonSize || 40)} iconSize={Number(props.iconSize || 18)} shape={stringProp("shape", "circle")} iconColor={styleProp("iconColor", stringProp("iconColor", "#ffffff"))} backgroundColor={styleProp("iconBackground", stringProp("iconBackground", stringProp("backgroundColor", "#0c2f55")))} buttonSizeCss={styleProp("buttonSize", cssLength(props.buttonSize, "40px"))} iconSizeCss={styleProp("iconSize", cssLength(props.iconSize, "18px"))} style={{ width: "100%", minWidth: 0 }} /></div>;

  if (node.type === "price-table") {
    const features = Array.isArray(props.features) ? props.features : [];
    const featured = Boolean(props.featured);
    return <section key={node.id} {...common} style={{ ...style, border: featured ? "2px solid #3984e8" : `1px solid ${styleProp("cardBorderColor", stringProp("cardBorderColor", "#dbe3ed"))}`, borderRadius: "10px", padding: 22, background: styleProp("cardBackground", stringProp("cardBackground", "#ffffff")), textAlign: "center" }}>{featured ? <span style={{ display: "inline-block", marginBottom: 10, padding: "4px 10px", borderRadius: 999, background: "#3984e8", color: "#ffffff", fontSize: 11, fontWeight: 700 }}>Featured</span> : null}<h3 style={{ color: styleProp("titleColor", stringProp("titleColor", "#0c2f55")) }}>{stringProp("title", "Plan")}</h3><strong style={{ color: styleProp("priceColor", stringProp("priceColor", "#3984e8")), fontSize: 30 }}>{stringProp("currency", "₹")}{stringProp("price", "0")}</strong><span> / {stringProp("period", "month")}</span><ul style={{ textAlign: "left" }}>{features.map((feature, index) => <li key={index}>{String(feature)}</li>)}</ul><a href={link(props.buttonUrl)} style={{ display: "inline-block", padding: "10px 16px", borderRadius: 6, textDecoration: "none", background: styleProp("buttonBackground", stringProp("buttonBackground", "#0c2f55")), color: styleProp("buttonColor", stringProp("buttonColor", "#ffffff")) }}>{stringProp("buttonText", "Choose Plan")}</a></section>;
  }
  if (node.type === "price-list") {
    const items = Array.isArray(props.items) ? props.items : [];
    return <ul key={node.id} {...common} style={{ ...style, listStyle: "none", padding: 0, margin: 0, display: style.display || "grid", gridTemplateColumns: style.gridTemplateColumns || "minmax(0, 1fr)", gap: style.gap || "10px" }}>{items.map((item, index) => { const entry = item && typeof item === "object" ? item as Record<string, unknown> : {}; return <li key={String(entry.id || index)} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderBottom: "1px solid #e2e8f0", paddingBottom: 8 }}><span><strong>{String(entry.title || (typeof item === "string" ? item : `Item ${index + 1}`))}</strong>{entry.description ? <div style={{ display: "block" }} dangerouslySetInnerHTML={{ __html: richTextValue(entry.description) }} /> : null}</span>{entry.price ? <strong>{String(entry.price)}</strong> : null}</li>; })}</ul>;
  }
  if (node.type === "call-to-action") return <section key={node.id} {...common}><h3>{stringProp("title")}</h3><div dangerouslySetInnerHTML={{ __html: richTextProp("description") }} /><a href={link(props.buttonUrl)}>{stringProp("buttonText", "Learn More")}</a></section>;
  if (node.type === "slides") {
    const rawSlides = Array.isArray(props.slides) ? props.slides : [];
    const slides: BannerSliderSlide[] = rawSlides.flatMap((item, index) => {
      if (!item || typeof item !== "object") return [];
      const entry = item as Record<string, unknown>;
      const rawButtons = Array.isArray(entry.buttons) ? entry.buttons : [];
      return [{
        id: typeof entry.id === "string" ? entry.id : String(index),
        heading: typeof entry.heading === "string" ? entry.heading : "",
        descriptionHtml: richTextValue(
          typeof entry.description === "string"
            ? entry.description
            : typeof entry.content === "string"
              ? entry.content
              : "",
        ),
        backgroundImage: typeof entry.backgroundImage === "string" ? entry.backgroundImage : typeof entry.image === "string" ? entry.image : "",
        backgroundColor: typeof entry.backgroundColor === "string" ? entry.backgroundColor : "",
        backgroundPosition: typeof entry.backgroundPosition === "string" ? entry.backgroundPosition : "center",
        overlayColor: typeof entry.overlayColor === "string" ? entry.overlayColor : "",
        overlayOpacity: Number(entry.overlayOpacity || 0),
        imageEffect: typeof entry.imageEffect === "string" ? entry.imageEffect : "none",
        headingColor: typeof entry.headingColor === "string" ? entry.headingColor : "",
        textColor: typeof entry.textColor === "string" ? entry.textColor : "",
        buttons: rawButtons.filter((button): button is Record<string, unknown> => Boolean(button) && typeof button === "object").slice(0, 3).map((button) => ({
          text: typeof button.text === "string" ? button.text : "",
          url: typeof button.url === "string" ? button.url : "",
          linkType: typeof button.linkType === "string" ? button.linkType : "normal",
          dynamicLink: typeof button.dynamicLink === "string" ? button.dynamicLink : "current-page",
          target: typeof button.target === "string" ? button.target : "_self",
          width: typeof button.width === "string" ? button.width : "fit-content",
          backgroundColor: typeof button.backgroundColor === "string" ? button.backgroundColor : "",
          textColor: typeof button.textColor === "string" ? button.textColor : "",
          hoverBackgroundColor: typeof button.hoverBackgroundColor === "string" ? button.hoverBackgroundColor : "",
          hoverTextColor: typeof button.hoverTextColor === "string" ? button.hoverTextColor : "",
          iconImage: typeof button.iconImage === "string" ? button.iconImage : "",
          iconPosition: typeof button.iconPosition === "string" ? button.iconPosition : "before",
        })),
      }];
    });

    return (
      <BannerSlider
        key={node.id}
        {...common}
        slides={slides}
        autoplay={props.autoplay !== false}
        autoplayDelay={Number(props.autoplayDelay || 5000)}
        navigation={props.navigation !== false}
        pagination={props.pagination !== false}
        transition={stringProp("transition", "slide")}
      />
    );
  }
  if (node.type === "image-carousel" || node.type === "media-carousel") {
    const raw = node.type === "image-carousel" ? props.images : node.type === "media-carousel" ? props.items : props.slides;
    const items = Array.isArray(raw) ? raw : [];
    return <div key={node.id} {...common} style={{ ...style, display: style.display || "flex", flexDirection: style.flexDirection || "row", alignItems: style.alignItems || "stretch", justifyContent: style.justifyContent || "flex-start", flexWrap: style.flexWrap || "nowrap", gap: style.gap || "12px", overflowX: (style.overflow || "auto") as CSSProperties["overflowX"] }}>{items.map((item, index) => {
      const entry = typeof item === "string" ? { url: item } : item && typeof item === "object" ? item as Record<string, unknown> : {};
      const src = imageUrl(entry.url || entry.src);
      return src ? <img key={index} src={src} alt={typeof entry.alt === "string" ? entry.alt : ""} style={{ maxWidth: "100%", width: 240, objectFit: "cover" }} /> : null;
    })}</div>;
  }
  if (node.type === "social-icons") {
    const icons = Array.isArray(props.icons) ? props.icons : [];
    const sizeCss = styleProp("iconSize", cssLength(props.iconSize, "22px"));
    const buttonSizeCss = styleProp("buttonSize", cssLength(props.buttonSize, "40px"));
    const shape = stringProp("shape", "circle");
    const layoutMode = stringProp("layoutMode", "inline");
    const iconGap = styleProp("iconGap", stringProp("iconGap", styleProp("gap", stringProp("gap", "12px"))));
    const radius = styleProp("shapeRadius", shape === "square" ? "4px" : shape === "rounded" ? "10px" : "999px");
    const getBrandColor = (value: string) => {
      const key = value.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (key.includes("facebook")) return "#1877f2";
      if (key.includes("instagram")) return "#e4405f";
      if (key.includes("youtube")) return "#ff0000";
      if (key.includes("linkedin")) return "#0a66c2";
      if (key === "google" || key.includes("googleplus")) return "#4285f4";
      if (key.includes("whatsapp")) return "#25d366";
      if (key.includes("pinterest")) return "#bd081c";
      if (key.includes("telegram")) return "#0088cc";
      if (key.includes("tiktok")) return "#000000";
      if (key.includes("snapchat")) return "#f5c400";
      if (key.includes("reddit")) return "#ff4500";
      if (key.includes("discord")) return "#5865f2";
      if (key.includes("github")) return "#181717";
      if (key.includes("gitlab")) return "#fc6d26";
      if (key.includes("soundcloud")) return "#ff5500";
      if (key.includes("tumblr")) return "#36465d";
      if (key.includes("mastodon")) return "#6364ff";
      if (key.includes("bluesky")) return "#0285ff";
      if (key.includes("wechat")) return "#07c160";
      if (key.includes("weibo")) return "#e6162d";
      if (key === "line") return "#06c755";
      if (key.includes("slack")) return "#4a154b";
      if (key.includes("medium")) return "#000000";
      if (key.includes("dribbble")) return "#ea4c89";
      if (key.includes("behance")) return "#1769ff";
      if (key.includes("twitch")) return "#9146ff";
      if (key.includes("spotify")) return "#1db954";
      if (key.includes("vimeo")) return "#1ab7ea";
      if (key.includes("twitter") || key === "x") return "#1da1f2";
      if (key.includes("threads")) return "#000000";
      return "#0c2f55";
    };
    return <div key={node.id} {...common} style={{ ...style, display: "flex", flexDirection: styleProp("social-layout-direction", layoutMode === "block" ? "column" : "row") as CSSProperties["flexDirection"], alignItems: styleProp("social-align-items", layoutMode === "block" ? "flex-start" : "center") as CSSProperties["alignItems"], justifyContent: styleProp("social-justify", "flex-start") as CSSProperties["justifyContent"], width: styleProp("social-width", "var(--builder-style-width, auto)") as CSSProperties["width"], flexWrap: styleProp("social-layout-wrap", layoutMode === "block" ? "nowrap" : "wrap") as CSSProperties["flexWrap"], gap: iconGap, rowGap: iconGap, columnGap: iconGap }}>
      {icons.map((icon, index) => {
        if (!icon || typeof icon !== "object") return null;
        const entry = icon as Record<string, unknown>;
        const name = String(entry.iconName || entry.name || "");
        const iconImage = imageUrl(entry.iconImage);
        const label = String(entry.label || entry.name || name || "Social");
        if (!themeIcons[name] && !iconImage) return null;
        const href = safeUrl(entry.url) || "#";
        const useBrandColors = props.useBrandColors !== false && (!props.iconColor || String(props.iconColor).toLowerCase() === "#ffffff" || props.useBrandColors === true);
        const normalIconColor = useBrandColors ? getBrandColor(name || label) : String(styleProp("iconColor", stringProp("iconColor", "#0c2f55")));
        const hoverIconColor = String(styleProp("hoverIconColor", stringProp("hoverIconColor", normalIconColor)));
        const normalBackground = String(styleProp("iconBackground", stringProp("iconBackground", "transparent")));
        const hoverBackground = String(styleProp("hoverBackgroundColor", stringProp("hoverBackgroundColor", "transparent")));
        const target = String(entry.target || props.target || "_blank") === "_self" ? "_self" : "_blank";
        return <PublicSocialIconLink key={String(entry.id || index)} href={href} label={label} target={target} iconName={name} iconImage={iconImage} size={String(sizeCss)} buttonSize={String(buttonSizeCss)} radius={String(radius)} iconColor={normalIconColor} hoverIconColor={hoverIconColor} backgroundColor={normalBackground} hoverBackgroundColor={hoverBackground} />;
      })}
    </div>;
  }
  if (node.type === "google-maps") {
    const address = encodeURIComponent(stringProp("address"));
    const zoom = Math.max(1, Math.min(21, Math.floor(Number(props.zoom) || 14)));
    return address ? <iframe key={node.id} {...common} title="Google Maps" loading="lazy" src={`https://www.google.com/maps?q=${address}&z=${zoom}&output=embed`} style={{ ...style, width: style.width || "100%", height: style.height || stringProp("height", "350px"), border: 0 }} /> : null;
  }
  if (node.type === "login-form") return <div key={node.id} {...common}><PublicBuilderLoginForm usernameLabel={stringProp("usernameLabel", "Username or Email")} passwordLabel={stringProp("passwordLabel", "Password")} submitText={stringProp("submitText", "Log In")} rememberMe={props.rememberMe !== false} style={{ width: "100%", minWidth: 0 }} /></div>;
  if (node.type === "lead-generation-form") {
    return <div key={node.id} {...common}><LeadGenerationForm /></div>;
  }
  if (node.type === "form") {
    const formId = stringProp("formId").trim();
    if (formId) {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(formId)) {
        return <div key={node.id} {...common}>Form configuration is invalid.</div>;
      }

      return (
        <div key={node.id} {...common}>
          <PublicShortcodeWidget code={`[connect_form id="${formId}"]`} embedded />
        </div>
      );
    }

    const fields = Array.isArray(props.fields) ? props.fields : [];
    if (!fields.length) {
      return (
        <div key={node.id} {...common} role="status">
          This form widget is not connected to a published form.
        </div>
      );
    }

    return <form key={node.id} {...common}>{fields.map((field, index) => {
      if (!field || typeof field !== "object") return null;
      const entry = field as Record<string, unknown>;
      const label = String(entry.label || "Field");
      return <label key={String(entry.id || index)} style={{ display: "block", marginBottom: 12 }}>{label}{entry.type === "textarea" ? <textarea name={String(entry.name || "")} required={Boolean(entry.required)} placeholder={String(entry.placeholder || "")} /> : <input type={["email", "tel", "number", "url"].includes(String(entry.type)) ? String(entry.type) : "text"} name={String(entry.name || "")} required={Boolean(entry.required)} placeholder={String(entry.placeholder || "")} />}</label>;
    })}<button type="submit">{stringProp("submitText", "Submit")}</button></form>;
  }
  if (node.type === "html") {
    const html = sanitizeHtml(stringProp("html"), {
      allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "figure", "figcaption"],
      allowedAttributes: { ...sanitizeHtml.defaults.allowedAttributes, "*": ["class", "style"], a: ["href", "target", "rel"], img: ["src", "alt", "title", "width", "height"] },
      allowedSchemes: ["http", "https", "mailto", "tel"],
      allowProtocolRelative: false,
    });
    return <div key={node.id} {...common} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  if (node.type === "lottie") {
    return <div key={node.id} {...common} style={{ ...style, width: style.width || "100%", minWidth: 0 }}><BuilderLottiePlayer src={stringProp("url")} autoplay={props.autoplay !== false} loop={props.loop !== false} speed={Number(props.speed ?? 1)} mode={stringProp("mode", "forward") as "forward" | "reverse" | "bounce"} style={{ width: "100%", height: stringProp("height", "240px") }} /></div>;
  }
  if (node.type === "shortcode") {
    return <div key={node.id} {...common}><PublicShortcodeWidget code={stringProp("shortcode")} /></div>;
  }
  if (node.type === "posts" || node.type === "loop-grid" || node.type === "loop-carousel") {
    return <div key={node.id} {...common}><PublicBuilderPosts postType={stringProp("postType", "post")} count={Number(props.count || 6)} columns={Number(props.columns || 3)} category={stringProp("category")} orderBy={stringProp("orderBy", "date")} order={stringProp("order", "desc")} showImage={props.showImage !== false} showTitle={props.showTitle !== false} showExcerpt={props.showExcerpt !== false} showDate={props.showDate !== false} showReadMore={props.showReadMore !== false} readMoreText={stringProp("readMoreText", "Read More")} imageHeight={styleProp("imageHeight", stringProp("imageHeight", "180px"))} cardBackground={styleProp("cardBackground", stringProp("cardBackground", "#ffffff"))} cardBorderColor={styleProp("cardBorderColor", stringProp("cardBorderColor", "#e2e8f0"))} cardRadius={styleProp("cardRadius", stringProp("cardRadius", "8px"))} gap={styleProp("gap", stringProp("gap", "18px"))} layout={node.type === "loop-carousel" ? "carousel" : "grid"} style={{ ...style, width: style.width || "100%", minWidth: 0 }} /></div>;
  }
  if (node.type === "post-tabs") {
    return <div key={node.id} {...common}><PublicBuilderPostTabs postType={stringProp("postType", "post")} tabs={Array.isArray(props.tabs) ? props.tabs as Array<{id?: string; title?: string; categorySlug?: string}> : []} count={Number(props.count || 4)} columns={Number(props.columns || 2)} orderBy={stringProp("orderBy", "date")} order={stringProp("order", "desc")} showImage={props.showImage !== false} showTitle={props.showTitle !== false} showExcerpt={props.showExcerpt !== false} showDate={props.showDate !== false} showReadMore={props.showReadMore !== false} readMoreText={stringProp("readMoreText", "Read More")} tabNormalColor={styleProp("tabNormalColor", stringProp("tabNormalColor", "#334155"))} tabNormalBackground={styleProp("tabNormalBackground", stringProp("tabNormalBackground", "#f1f5f9"))} tabActiveColor={styleProp("tabActiveColor", stringProp("tabActiveColor", "#ffffff"))} tabActiveBackground={styleProp("tabActiveBackground", stringProp("tabActiveBackground", "#0c2f55"))} tabHoverColor={styleProp("tabHoverColor", stringProp("tabHoverColor", "#0c2f55"))} tabHoverBackground={styleProp("tabHoverBackground", stringProp("tabHoverBackground", "#e2e8f0"))} gap={styleProp("gap", stringProp("gap", "16px"))} imageHeight={styleProp("imageHeight", stringProp("imageHeight", "150px"))} cardBackground={styleProp("cardBackground", stringProp("cardBackground", "#ffffff"))} cardBorderColor={styleProp("cardBorderColor", stringProp("cardBorderColor", "#e2e8f0"))} cardRadius={styleProp("cardRadius", stringProp("cardRadius", "8px"))} style={{ ...style, width: style.width || "100%", minWidth: 0 }} /></div>;
  }

  return <div key={node.id} {...common}>{text(node)}</div>;
}

function collectFontFamilies(
  nodes: BuilderNode[],
  families: Set<string>
) {
  for (const node of nodes) {
    const family = resolveBuilderStyles(node.styles, "desktop").typography?.fontFamily?.trim();
    if (family) families.add(family);
    if (node.children) collectFontFamilies(node.children, families);
  }
}

export default function PublicBuilderDocument({
  layout,
  globalStyles,
  postContext,
  postUrlPrefix = "/blog",
}: {
  layout: BuilderLayout;
  globalStyles?: BuilderGlobalStyles | null;
  postContext?: PublicBuilderPostContext;
  postUrlPrefix?: string;
}) {
  // Every page, header, footer and post document receives an independent CSS
  // scope. Builder node IDs can repeat across documents (for example the
  // default-section ID), so unscoped selectors make one document's responsive
  // padding/margins affect another document.
  const documentId = useId();
  const documentSelector = `[data-builder-document-id=${JSON.stringify(documentId)}]`;

  const fontFamilies = new Set(
    (globalStyles?.fonts ?? [])
      .map((font) => font.family.trim())
      .filter(isSafeBuilderFontStack)
  );
  collectFontFamilies(layout.root, fontFamilies);
  const googleFonts = [...new Set([...fontFamilies]
    .map(getGoogleFontFamily)
    .filter((family) => family && !/^(arial|helvetica|sans-serif|serif|monospace|system-ui)$/i.test(family))
  )];
  const googleFontsQuery = new URLSearchParams();
  for (const family of googleFonts) {
    googleFontsQuery.append("family", family);
  }

  const globalColorVariables = Object.fromEntries(
    (globalStyles?.colors ?? [])
      .filter(
        (color) =>
          /^[a-zA-Z0-9_-]+$/.test(color.id) &&
          /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i.test(
            color.value
          )
      )
      .map((color) => [`--builder-color-${color.id}`, color.value])
  );
  const globalFontVariables: Record<string, string> = {};
  for (const font of globalStyles?.fonts ?? []) {
    if (!/^[a-zA-Z0-9_-]+$/.test(font.id) || !isSafeBuilderFontStack(font.family)) continue;
    globalFontVariables[`--builder-font-${font.id}`] = font.family.trim();
    if (font.weight && /^(?:[1-9]00|normal|bold|bolder|lighter)$/.test(font.weight)) {
      globalFontVariables[`--builder-font-weight-${font.id}`] = font.weight;
    }
    if (font.size && /^\d+(?:\.\d+)?(?:px|rem|em|vw|vh|%)$/.test(font.size)) {
      globalFontVariables[`--builder-font-size-${font.id}`] = font.size;
    }
    if (font.lineHeight && /^(?:\d+(?:\.\d+)?)(?:px|rem|em|%)?$/.test(font.lineHeight)) {
      globalFontVariables[`--builder-font-line-height-${font.id}`] = font.lineHeight;
    }
  }
  const responsiveStyles = [
    responsiveCss(layout.root, documentSelector),
    motionCss(layout.root),
    customCss(layout.root, documentSelector),
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <>
      {googleFonts.length > 0 && (
        <>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link
            rel="stylesheet"
            href={`https://fonts.googleapis.com/css2?${googleFontsQuery.toString()}&display=swap`}
          />
        </>
      )}
      <div
        className="public-builder-document"
        data-builder-document-id={documentId}
        style={{
          width: "100%",
          minWidth: 0,
          maxWidth: "100%",
          boxSizing: "border-box",
          overflowX: "clip",
          fontFamily:
            globalStyles?.fonts.find((font) => font.id === "primary-font")
              ?.family || undefined,
          ...globalColorVariables,
          ...globalFontVariables,
        } as CSSProperties}
      >
        {responsiveStyles ? (
          <style>{responsiveStyles}</style>
        ) : null}
        {layout.root.map((node) => (
          <Fragment key={node.id}>{renderNode(node, postContext, postUrlPrefix)}</Fragment>
        ))}
      </div>
    </>
  );
}
/* ELEMENTOR INDEPENDENT WIDTHS + PUBLIC LAYOUT V4 START */

// CONNECT_BUILDER_ELEMENTOR_LAYOUT_CLEANUP_V1
/* CONNECT ELEMENTOR 4.4.2 LAYOUT PARITY V1 END */
// CONNECT_BUILDER_ELEMENTOR_LAYOUT_PARITY_V2
