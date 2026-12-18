"use client";

/* eslint-disable @next/next/no-img-element -- Builder previews render arbitrary CMS media URLs with user-defined dimensions. */

import {
  Children,
  createElement,
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useContext,
  isValidElement,
  type ChangeEvent,
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";

import {
  SortableContext,
  useSortable,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import {
  Monitor,
  Tablet,
  Smartphone,
  Save,
  Eye,
  Upload,
  Layers,
  Settings2,
  Plus,
  Minus,
  Trash2,
  Copy,
  Loader2,
  ArrowLeft,
  LayoutGrid,
  Undo2,
  Redo2,
  ChevronRight,
  ChevronDown,
  Search,
  Move,
  Pencil,
  Image as ImageIcon,
  Video,
  Music,
  X,
  Download,
  FileUp,
  History,
  Lock,
  Unlock,
  EyeOff,
  RotateCcw,
  Link2,
  Unlink,
} from "lucide-react";
import * as LucideIcons from "lucide-react";

import Link from "next/link";
import sanitizeHtml from "sanitize-html";
import { sanitizeBuilderRichText } from "@/lib/builder/rich-text";
import MediaPickerModal, {
  type MediaPickerItem,
} from "@/components/admin/MediaPickerModal";
import IconPicker from "@/components/admin/IconPicker";
import BuilderRichTextEditor from "@/components/admin/BuilderRichTextEditor";
import BannerSlider, {
  type BannerSliderSlide,
} from "@/components/public/BannerSlider";
import PublicFooter from "@/components/public/PublicFooter";
import PublicHeader from "@/components/public/PublicHeader";
import PublicThemeRenderer from "@/components/public/PublicThemeRenderer";
import PublicShortcodeWidget from "@/components/public/PublicShortcodeWidget";
import LeadGenerationForm from "@/plugins/connect-lead-generation/components/LeadGenerationForm";
import BuilderDivider from "@/components/public/BuilderDivider";
import BuilderVideoPlayer from "@/components/public/BuilderVideoPlayer";
import BuilderLottiePlayer from "@/components/public/BuilderLottiePlayer";
import BuilderBackgroundVideo from "@/components/public/BuilderBackgroundVideo";
import BuilderBackgroundSlideshow from "@/components/public/BuilderBackgroundSlideshow";
import { themeIcons, themeIconLabels } from "@/components/public/theme-icons";
import {
  builderSpacingCss,
  combineBuilderSpacing,
} from "@/lib/builder/spacing";
import { builderBorderToCss } from "@/lib/builder/border";
import {
  resolveBuilderStyleInteraction,
  resolveBuilderProps,
  resolveBuilderStyles,
  setBuilderPropForDevice,
  setBuilderStyleForDevice,
} from "@/lib/builder/responsive";

import styles from "./UniversalBuilder.module.css";
import BuilderStructurePicker, { type BuilderStructureSelection } from "./BuilderStructurePicker";
import BuilderFormControls from "./BuilderFormControls";
import BuilderColorPicker from "./BuilderColorPicker";

import type { FormField } from "@/lib/forms";

import type {
  BuilderDevice,
  BuilderKind,
  BuilderLayout,
  BuilderNode,
  BuilderTarget,
  BuilderGlobalStyles,
  BuilderSpacing,
  BuilderBackground,
  BuilderTypography,
  BuilderBorder,
  ResponsiveValue,
  BuilderStyle,
  BuilderStyleInteraction,
  BuilderStyleInteractionState,
} from "@/lib/builder/types";

import {
  DEFAULT_GLOBAL_STYLES,
  createDefaultLayout,
  createDefaultNode,
  createDefaultSettings,
  createDefaultConditions,
  createDocumentKey,
} from "@/lib/builder/defaults";

import {
  BUILDER_WIDGETS,
  BUILDER_WIDGET_CATEGORIES,
  formatBuilderCounterNumber,
  getBuilderAlertColors,
  getBuilderProgressColor,
  getBuilderWidgetsByCategory,
} from "@/lib/builder/widgets";

type BuilderTextInlineStyle = CSSProperties & {
  "--builder-alert-dismiss-color"?: string;
  "--builder-alert-dismiss-hover-color"?: string;
  "--builder-alert-dismiss-transition"?: string;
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

type Props = {
  target: BuilderTarget;
};

type BuilderPageOption = {
  id: string;
  title: string;
  slug: string;
  status?: string;
};

type BuilderFormOption = {
  id: string;
  title: string;
  slug: string;
  status?: string;
};

type BuilderFormPreviewDraft = {
  title: string;
  description: string;
  slug: string;
  fields: FormField[];
  settings: unknown;
  styles: unknown;
};

const BuilderGlobalColorsContext = createContext<BuilderGlobalStyles["colors"]>([]);

function isSafeBuilderFontStack(value: string): boolean {
  const family = value.trim();
  if (!family || family.length > 180) return false;
  return /^(?:"[^"\r\n]+"|'[^'\r\n]+'|[\p{L}\d _-]+)(?:\s*,\s*(?:"[^"\r\n]+"|'[^'\r\n]+'|[\p{L}\d _-]+))*$/u.test(family);
}

function globalStyleVariables(globalStyles: BuilderGlobalStyles): CSSProperties {
  const variables: Record<string, string> = {};
  for (const color of globalStyles.colors) {
    if (
      /^[a-zA-Z0-9_-]+$/.test(color.id) &&
      /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i.test(color.value)
    ) {
      variables[`--builder-color-${color.id}`] = color.value;
    }
  }
  for (const font of globalStyles.fonts) {
    if (/^[a-zA-Z0-9_-]+$/.test(font.id) && isSafeBuilderFontStack(font.family)) {
      variables[`--builder-font-${font.id}`] = font.family.trim();
      if (font.weight && /^(?:[1-9]00|normal|bold|bolder|lighter)$/.test(font.weight)) {
        variables[`--builder-font-weight-${font.id}`] = font.weight;
      }
      if (font.size && /^\d+(?:\.\d+)?(?:px|rem|em|vw|vh|%)$/.test(font.size)) {
        variables[`--builder-font-size-${font.id}`] = font.size;
      }
      if (font.lineHeight && /^(?:\d+(?:\.\d+)?)(?:px|rem|em|%)?$/.test(font.lineHeight)) {
        variables[`--builder-font-line-height-${font.id}`] = font.lineHeight;
      }
    }
  }
  return variables as CSSProperties;
}

type HistoryState = {
  root: BuilderNode[];
};

type GlobalTemplatePreview = {
  documentKey: string;
  title: string;
  status: string;
  root: BuilderNode[];
};

type GlobalTemplatePreviews = {
  key: string;
  header: GlobalTemplatePreview | null;
  footer: GlobalTemplatePreview | null;
  error?: string;
};

type MediaItem = {
  id: string;
  fileName?: string;
  originalName?: string;
  filePath?: string;
  url?: string;
  altText?: string;
  title?: string;
  mimeType?: string;
};

type LinkSuggestion = {
  label: string;
  value: string;
};

type IconPickerTarget =
  | { kind: "button"; value: string }
  | { kind: "widget"; value: string }
  | { kind: "nodeProp"; key: string; value: string }
  | { kind: "repeaterItem"; index: number; key: "items" | "icons" | "tabs"; value: string }
  | { kind: "slideButton"; slideIndex: number; buttonIndex: number; value: string }
  | null;

type NodeContextMenu = {
  nodeId: string;
  left: number;
  top: number;
} | null;

type LayoutPickerContext = {
  parentId: string | null;
  rootSection: boolean;
  insertIndex?: number;
} | null;

type DocumentResponse = {
  success?: boolean;
  message?: string;
  document?: {
    id: string;
    documentKey: string;
    kind: BuilderKind;
    title: string;
    slug?: string | null;
    targetId?: string | null;
    postTypeSlug?: string | null;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    layout: BuilderLayout;
    settings?: Record<string, unknown> | null;
    globalStyles?: BuilderGlobalStyles | null;
    conditions?: Record<string, unknown> | null;
    updatedAt?: string;
  } | null;
};

type RevisionItem = {
  id: string;
  revisionNo: number;
  title: string;
  message?: string | null;
  createdAt?: string;
};

type PublicViewTarget = {
  key: string;
  path: string;
  status: string;
};

type MediaTarget =
  | "widget"
  | "widgetIcon"
  | "background"
  | "backgroundSlideshow"
  | "hoverBackground"
  | "backgroundOverlay"
  | "hoverBackgroundOverlay"
  | "videoPoster"
  | "videoFile"
  | "audioFile"
  | "slideBackground"
  | "slideButtonIcon"
  | "carouselItem"
  | "repeaterIcon"
  | "menuMobileLogo";

type BuilderMenuItem = {
  id: string;
  label: string;
  url: string | null;
  target: string;
  children: BuilderMenuItem[];
};

type BuilderMenu = {
  id: string;
  name: string;
  location?: "HEADER" | "FOOTER" | null;
};

function normalizePublicMenuItems(value: unknown): BuilderMenuItem[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item): BuilderMenuItem[] => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    if (typeof record.id !== "string" || typeof record.label !== "string") {
      return [];
    }

    return [{
      id: record.id,
      label: record.label,
      url:
        typeof record.href === "string"
          ? record.href
          : typeof record.url === "string"
            ? record.url
            : null,
      target: typeof record.target === "string" ? record.target : "_self",
      children: normalizePublicMenuItems(record.children),
    }];
  });
}

function normalizeBuilderMenus(value: unknown): BuilderMenu[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((menu): BuilderMenu[] => {
    if (!menu || typeof menu !== "object") return [];
    const record = menu as Record<string, unknown>;
    if (typeof record.id !== "string" || typeof record.name !== "string") {
      return [];
    }

    return [{
      id: record.id,
      name: record.name,
      location:
        record.location === "HEADER" || record.location === "FOOTER"
          ? record.location
          : null,
    }];
  });
}

function mergeSiteGlobalStyles(
  siteStyles: BuilderGlobalStyles | null | undefined,
  documentStyles: BuilderGlobalStyles | null | undefined,
): BuilderGlobalStyles {
  const site = siteStyles || DEFAULT_GLOBAL_STYLES;
  const document = documentStyles || { colors: [], fonts: [] };
  const siteColorIds = new Set(site.colors.map((item) => item.id));
  const siteFontIds = new Set(site.fonts.map((item) => item.id));
  return {
    colors: [
      ...site.colors,
      ...document.colors.filter((item) => !siteColorIds.has(item.id)),
    ],
    fonts: [
      ...site.fonts,
      ...document.fonts.filter((item) => !siteFontIds.has(item.id)),
    ],
  };
}

const KIND_LABELS: Record<BuilderKind, string> = {
  header: "Header",
  footer: "Footer",
  page: "Page",
  post: "Post",
  single: "Single Template",
  archive: "Archive Template",
  custom: "Custom Post Type",
};

const LAYOUT_TYPES = new Set(["section", "inner-section", "container", "row", "column", "grid", "sidebar"]);

// Generic Typography controls are reserved for widgets that actually render text.
// Pure media/image widgets retain only their relevant media and layout controls.
const TEXT_TYPOGRAPHY_WIDGET_TYPES = new Set([
  "heading", "text", "button", "icon-box", "icon-list", "image-box",
  "counter", "progress", "site-title", "breadcrumbs", "search-form", "menu",
  "posts", "loop-grid", "post-tabs", "loop-carousel", "post-title",
  "post-content", "post-excerpt", "post-info", "author-box", "post-navigation",
  "archive-title", "archive-description", "pagination", "accordion", "toggle",
  "tabs", "testimonial", "call-to-action", "flip-box", "countdown",
  "animated-headline", "share-buttons", "price-table", "price-list", "form",
  "lead-generation-form", "login-form", "shortcode", "alert", "read-more",
]);

const isBuilderTextBoxType = (type: string) => type === "image-box" || type === "icon-box";
const getBuilderTextBoxStyleKey = (
  type: string,
  target: "title" | "description",
): "imageBoxTitle" | "imageBoxDescription" | "iconBoxTitle" | "iconBoxDescription" => {
  if (type === "icon-box") return target === "title" ? "iconBoxTitle" : "iconBoxDescription";
  return target === "title" ? "imageBoxTitle" : "imageBoxDescription";
};


const GOOGLE_FONT_FAMILIES = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Poppins",
  "Nunito",
  "Nunito Sans",
  "Playfair Display",
  "Merriweather",
  "Source Sans 3",
  "PT Sans",
  "Oswald",
  "Raleway",
  "Ubuntu",
  "Work Sans",
  "DM Sans",
  "Manrope",
  "Outfit",
  "Plus Jakarta Sans",
  "Fira Sans",
  "Rubik",
  "Mukta",
  "Noto Sans",
  "Noto Serif",
  "Karla",
  "Barlow",
  "Cabin",
  "Libre Baskerville",
];

const CONTROL_STYLE: CSSProperties = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  border: "1px solid #cbd5e1",
  borderRadius: 5,
  padding: "8px 9px",
  background: "#fff",
  color: "#1e293b",
  fontSize: 13,
};

const BUTTON_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 5,
  border: "1px solid #cbd5e1",
  background: "#fff",
  borderRadius: 5,
  padding: "7px 9px",
  color: "#334155",
  fontSize: 12,
  cursor: "pointer",
};

const makeId = (type: string) =>
  `${type}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

function cloneNode(node: BuilderNode): BuilderNode {
  return {
    ...node,
    id: makeId(node.type),
    props: structuredClone(node.props || {}),
    styles: structuredClone(node.styles || {}),
    advanced: node.advanced ? structuredClone(node.advanced) : undefined,
    dynamicBindings: node.dynamicBindings ? structuredClone(node.dynamicBindings) : undefined,
    children: (node.children || []).map(cloneNode),
  };
}

function findNode(nodes: BuilderNode[], id: string | null): BuilderNode | null {
  if (!id) return null;

  for (const node of nodes) {
    if (node.id === id) return node;

    const found = findNode(node.children || [], id);

    if (found) return found;
  }

  return null;
}

function hasResponsiveOverrides(
  node: BuilderNode,
  device: Exclude<BuilderDevice, "desktop">,
): boolean {
  const styleOverrides = node.styles.responsive?.[device];
  const hasTopLevelStyleOverride = Object.entries(node.styles).some(
    ([key, value]) =>
      key !== "responsive" &&
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      device in value,
  );
  const responsiveProps = node.props.__responsive;
  const deviceProps =
    responsiveProps &&
    typeof responsiveProps === "object" &&
    !Array.isArray(responsiveProps)
      ? (responsiveProps as Record<string, unknown>)[device]
      : undefined;
  const widthMode = node.advanced?.widthMode;
  const hasWidthMode =
    Boolean(widthMode) &&
    typeof widthMode === "object" &&
    widthMode[device] !== undefined;
  const visibilityKey = device === "tablet" ? "hideOnTablet" : "hideOnMobile";

  return Boolean(
    (styleOverrides && Object.keys(styleOverrides).length) ||
      hasTopLevelStyleOverride ||
      (deviceProps &&
        typeof deviceProps === "object" &&
        !Array.isArray(deviceProps) &&
        Object.keys(deviceProps).length) ||
      hasWidthMode ||
      node.advanced?.[visibilityKey] !== undefined,
  );
}

function findParent(
  nodes: BuilderNode[],
  id: string,
  parentId: string | null = null,
): string | null | undefined {
  for (const node of nodes) {
    if (node.id === id) return parentId;

    const result = findParent(node.children || [], id, node.id);

    if (result !== undefined) return result;
  }

  return undefined;
}

function updateTree(
  nodes: BuilderNode[],
  id: string,
  updater: (node: BuilderNode) => BuilderNode,
): BuilderNode[] {
  return nodes.map((node) => {
    if (node.id === id) {
      return updater(node);
    }

    return {
      ...node,
      children: updateTree(node.children || [], id, updater),
    };
  });
}

function removeTree(
  nodes: BuilderNode[],
  id: string,
): {
  nodes: BuilderNode[];
  removed: BuilderNode | null;
} {
  const index = nodes.findIndex((node) => node.id === id);

  if (index !== -1) {
    const next = [...nodes];
    const [removed] = next.splice(index, 1);

    return {
      nodes: next,
      removed,
    };
  }

  let removed: BuilderNode | null = null;

  const next = nodes.map((node) => {
    const result = removeTree(node.children || [], id);

    if (result.removed) {
      removed = result.removed;

      return {
        ...node,
        children: result.nodes,
      };
    }

    return node;
  });

  return {
    nodes: next,
    removed,
  };
}

function insertTree(
  nodes: BuilderNode[],
  parentId: string | null,
  node: BuilderNode,
): BuilderNode[] {
  if (!parentId) {
    return [...nodes, node];
  }

  return nodes.map((item) => {
    if (item.id === parentId) {
      return {
        ...item,
        children: [...(item.children || []), node],
      };
    }

    return {
      ...item,
      children: insertTree(item.children || [], parentId, node),
    };
  });
}

function getAllNodeIds(nodes: BuilderNode[]): string[] {
  return nodes.flatMap((node) => [
    node.id,
    ...getAllNodeIds(node.children || []),
  ]);
}

function replaceSiblingList(
  nodes: BuilderNode[],
  parentId: string | null,
  siblings: BuilderNode[],
): BuilderNode[] {
  if (parentId === null) return siblings;

  return updateTree(nodes, parentId, (node) => ({
    ...node,
    children: siblings,
  }));
}

function insertBeforeNode(
  nodes: BuilderNode[],
  parentId: string | null,
  overId: string,
  newNode: BuilderNode,
): BuilderNode[] {
  const siblings =
    parentId === null ? nodes : findNode(nodes, parentId)?.children || [];

  const index = siblings.findIndex((item) => item.id === overId);

  if (index === -1) {
    return insertTree(nodes, parentId, newNode);
  }

  const next = [...siblings];

  next.splice(index, 0, newNode);

  return replaceSiblingList(nodes, parentId, next);
}

function insertAfterNode(
  nodes: BuilderNode[],
  parentId: string | null,
  afterId: string,
  newNode: BuilderNode,
): BuilderNode[] {
  const siblings =
    parentId === null ? nodes : findNode(nodes, parentId)?.children || [];
  const index = siblings.findIndex((item) => item.id === afterId);
  if (index === -1) return insertTree(nodes, parentId, newNode);
  const next = [...siblings];
  next.splice(index + 1, 0, newNode);
  return replaceSiblingList(nodes, parentId, next);
}

function moveNode(
  root: BuilderNode[],
  activeId: string,
  overId: string,
  parentId: string | null,
): BuilderNode[] {
  const activeNode = findNode(root, activeId);

  if (!activeNode || activeId === overId) {
    return root;
  }

  const descendants = getAllNodeIds([activeNode]);

  if (parentId && descendants.includes(parentId)) {
    return root;
  }

  const sourceParent = findParent(root, activeId);

  if (sourceParent === undefined) {
    return root;
  }

  // Same parent: reorder from the original array.
  if (sourceParent === parentId && overId) {
    const siblings =
      parentId === null ? root : findNode(root, parentId)?.children || [];

    const oldIndex = siblings.findIndex((item) => item.id === activeId);

    const newIndex = siblings.findIndex((item) => item.id === overId);

    if (oldIndex === -1 || newIndex === -1) {
      return root;
    }

    return replaceSiblingList(
      root,
      parentId,
      arrayMove(siblings, oldIndex, newIndex),
    );
  }

  const removed = removeTree(root, activeId);

  if (!removed.removed) {
    return root;
  }

  if (overId) {
    const targetParent = findParent(removed.nodes, overId);

    if (targetParent === undefined || targetParent !== parentId) {
      return root;
    }

    return insertBeforeNode(removed.nodes, parentId, overId, removed.removed);
  }

  return insertTree(removed.nodes, parentId, removed.removed);
}

function getResponsiveValue<T>(
  value:
    | T
    | {
        desktop?: T;
        tablet?: T;
        mobile?: T;
      }
    | undefined,
  device: BuilderDevice,
): T | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object" || Array.isArray(value)) return value as T;

  const responsive = value as { desktop?: T; tablet?: T; mobile?: T };
  if (!("desktop" in responsive || "tablet" in responsive || "mobile" in responsive)) {
    return value as T;
  }

  // Tablet/Mobile inherit from Desktop only. They never inherit from each other.
  return responsive[device] ?? responsive.desktop;
}

function getResponsiveScalar<T extends string | number>(
  value:
    | T
    | {
        desktop?: T;
        tablet?: T;
        mobile?: T;
      }
    | undefined,
  device: BuilderDevice,
): T | undefined {
  if (typeof value === "string" || typeof value === "number") return value as T;
  return value?.[device] ?? value?.desktop;
}

function getWidthMode(
  value:
    | "default"
    | "inline"
    | "full"
    | "custom"
    | { desktop?: "default" | "inline" | "full" | "custom"; tablet?: "default" | "inline" | "full" | "custom"; mobile?: "default" | "inline" | "full" | "custom" }
    | undefined,
  device: BuilderDevice,
): "default" | "inline" | "full" | "custom" {
  if (typeof value === "string") return value;
  return value?.[device] ?? value?.desktop ?? "default";
}

function getNodeText(node: BuilderNode): string {
  const props = node.props;

  if (typeof props.text === "string") {
    return props.text;
  }

  if (typeof props.content === "string") {
    return props.content;
  }

  if (typeof props.title === "string") {
    return props.title;
  }

  return node.label;
}

function getLayoutHtmlTag(node: BuilderNode) {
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

function safeMediaUrl(value: string): string {
  const url = value.trim();

  if (!url || /^(javascript|vbscript|data):/i.test(url)) {
    return "";
  }

  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) {
    return url;
  }

  try {
    return ["http:", "https:"].includes(new URL(url).protocol) ? url : "";
  } catch {
    return "";
  }
}

function cssLength(value: unknown, fallback: string): string {
  if (typeof value === "number" && Number.isFinite(value)) return `${value}px`;
  if (typeof value === "string" && value.trim()) return value.trim();
  return fallback;
}

function backgroundToCss(
  background?: BuilderBackground,
  device: BuilderDevice = "desktop",
): CSSProperties {
  if (!background) return {};

  const result: CSSProperties = {};
  const isImageBackground = background.type === "image";
  const backgroundColor = getResponsiveScalar(background.color, device);
  if (backgroundColor) result.backgroundColor = backgroundColor;

  const layers: string[] = [];
  if (background.type === "gradient") {
    const gradient = background.gradient;
    if (gradient?.stops?.length) {
      const stops = gradient.stops.map((stop) => `${stop.color} ${stop.position}%`).join(", ");
      layers.push(
        gradient.type === "radial"
          ? `radial-gradient(${gradient.position || "center"}, ${stops})`
          : `linear-gradient(${gradient.angle ?? 135}deg, ${stops})`,
      );
    } else if (gradient) {
      layers.push(`linear-gradient(${gradient.angle ?? 135}deg, ${gradient.color1 || "#3984e8"}, ${gradient.color2 || "#0c2f55"})`);
    }
  }

  const image = isImageBackground ? safeMediaUrl(background.image || "") : "";
  const overlayImage = safeMediaUrl(background.overlayImage || "");
  if (image) layers.push(`url(${JSON.stringify(image)})`);
  if (overlayImage) layers.unshift(`url(${JSON.stringify(overlayImage)})`);

  const overlayOpacity = Math.max(0, Math.min(1, Number(background.overlayOpacity) || 0));
  if (background.overlayColor && overlayOpacity > 0) {
    const overlayColor = `color-mix(in srgb, ${background.overlayColor} ${Math.round(overlayOpacity * 100)}%, transparent)`;
    layers.unshift(`linear-gradient(${overlayColor}, ${overlayColor})`);
  }
  if (layers.length) result.backgroundImage = layers.join(", ");

  if (background.position || isImageBackground || overlayImage) {
    result.backgroundPosition = background.position || "center center";
  }
  if (background.positionX || background.positionY) {
    result.backgroundPosition = `${getResponsiveScalar(background.positionX, device) || "50%"} ${getResponsiveScalar(background.positionY, device) || "50%"}`;
  }
  if (background.size || isImageBackground || overlayImage) result.backgroundSize = background.size || "contain";
  if (background.repeat || isImageBackground || overlayImage) {
    result.backgroundRepeat = (background.repeat || "no-repeat") as CSSProperties["backgroundRepeat"];
  }
  if (background.attachment || isImageBackground || overlayImage) {
    result.backgroundAttachment = (background.attachment || "scroll") as CSSProperties["backgroundAttachment"];
  }
  if (background.blendMode) {
    result.backgroundBlendMode = background.blendMode as CSSProperties["backgroundBlendMode"];
  }
  return result;
}

function builderTransformCss(transform: BuilderStyle["transformSettings"]) {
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

function builderInteractionStyleCss(
  interaction: BuilderStyleInteraction,
  device: BuilderDevice,
): CSSProperties {
  const style: CSSProperties = {};
  if (interaction.color !== undefined) {
    style.color = getResponsiveScalar(interaction.color, device);
  }
  Object.assign(style, backgroundToCss(interaction.background, device));

  const border = interaction.border;
  if (border) Object.assign(style, builderBorderToCss(border, device));

  const typography = interaction.typography;
  if (typography) {
    style.fontFamily = typography.fontFamily;
    style.fontSize = getResponsiveValue(typography.fontSize, device);
    style.fontWeight = typography.fontWeight;
    style.lineHeight = typography.lineHeight;
    style.letterSpacing = typography.letterSpacing;
    style.wordSpacing = typography.wordSpacing;
    style.fontStyle = typography.fontStyle;
    style.textTransform = typography.textTransform;
    style.textDecoration = typography.textDecoration;
    style.textAlign = getResponsiveValue(typography.textAlign, device);
    style.textShadow = typography.textShadow;
    style.WebkitTextStroke = typography.textStroke;
  }

  if (interaction.blendMode !== undefined) {
    style.mixBlendMode = interaction.blendMode as CSSProperties["mixBlendMode"];
  }
  if (interaction.opacity !== undefined) style.opacity = interaction.opacity;
  if (interaction.boxShadow !== undefined) style.boxShadow = interaction.boxShadow;
  if (interaction.transformSettings) {
    style.transform = builderTransformCss(interaction.transformSettings);
    style.transformOrigin = interaction.transformSettings.origin || "center center";
  }
  if (interaction.filters) {
    const filters = interaction.filters;
    const values = [
      filters.blur ? `blur(${filters.blur}px)` : "",
      filters.brightness !== undefined ? `brightness(${filters.brightness}%)` : "",
      filters.contrast !== undefined ? `contrast(${filters.contrast}%)` : "",
      filters.saturation !== undefined ? `saturate(${filters.saturation}%)` : "",
      filters.hue ? `hue-rotate(${filters.hue}deg)` : "",
      filters.grayscale ? `grayscale(${filters.grayscale}%)` : "",
      filters.sepia ? `sepia(${filters.sepia}%)` : "",
      filters.invert ? `invert(${filters.invert}%)` : "",
    ].filter(Boolean);
    if (values.length) style.filter = values.join(" ");
  }

  return style;
}

function expandCanvasMarginShorthand(value: unknown): {
  top: string;
  right: string;
  bottom: string;
  left: string;
} {
  const input = String(value ?? "0px").trim();
  if (!input) return { top: "0px", right: "0px", bottom: "0px", left: "0px" };

  // Split at top-level whitespace only, preserving function values like calc().
  const tokens: string[] = [];
  let token = "";
  let depth = 0;
  let quote: "'" | '"' | null = null;
  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quote) {
      token += character;
      if (character === quote && input[index - 1] !== "\\") quote = null;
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

  const values = tokens.length ? tokens : ["0px"];
  if (values.length === 1) return { top: values[0], right: values[0], bottom: values[0], left: values[0] };
  if (values.length === 2) return { top: values[0], right: values[1], bottom: values[0], left: values[1] };
  if (values.length === 3) return { top: values[0], right: values[1], bottom: values[2], left: values[1] };
  return { top: values[0], right: values[1], bottom: values[2], left: values[3] };
}

function getNodeInlineStyle(
  node: BuilderNode,
  device: BuilderDevice,
): CSSProperties {
  const style: CSSProperties = {};
  const s = resolveBuilderStyles(node.styles, device);

  const put = (key: string, value: unknown) => {
    if (value !== undefined && value !== null && value !== "") {
      (style as unknown as Record<string, unknown>)[key] = value;
    }
  };

  const declaredWidth = getResponsiveValue(s.width, device);
  put("width", declaredWidth);
  const widthMode = getWidthMode(node.advanced?.widthMode, device);
  if (widthMode === "inline") put("width", "fit-content");
  if (widthMode === "full") put("width", "100%");
  if (widthMode === "default" && !String(declaredWidth ?? "").trim()) style.width = undefined;

  // Legacy Section/Container documents stored their boxed width in props.containerWidth.
  // Keep it as the outer width until a dedicated Layout > Width is saved.
  if (
    !String(declaredWidth ?? "").trim() &&
    widthMode === "default" &&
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
  put("height", getResponsiveValue(s.height, device));
  put("minWidth", getResponsiveValue(s.minWidth, device));
  put("maxWidth", getResponsiveValue(s.maxWidth, device));
  put("minHeight", getResponsiveValue(s.minHeight, device));
  put("maxHeight", getResponsiveValue(s.maxHeight, device));

  put("display", getResponsiveValue(s.display, device));
  put("flexDirection", getResponsiveValue(s.direction, device));
  put("justifyContent", getResponsiveValue(s.justifyContent, device));
  put("justifyItems", getResponsiveValue(s.justifyItems, device));
  put("justifySelf", getResponsiveValue(s.justifySelf, device));
  put("alignItems", getResponsiveValue(s.alignItems, device));
  put("alignContent", getResponsiveValue(s.alignContent, device));
  put("alignSelf", getResponsiveValue(s.alignSelf, device));
  put("flexWrap", getResponsiveValue(s.flexWrap, device));

  put("gap", getResponsiveValue(s.gap, device));
  put("rowGap", getResponsiveValue(s.rowGap, device));
  put("columnGap", getResponsiveValue(s.columnGap, device));

  put("flexGrow", getResponsiveValue(s.flexGrow, device));
  put("flexShrink", getResponsiveValue(s.flexShrink, device));
  put("flexBasis", getResponsiveValue(s.flexBasis, device));
  put("order", getResponsiveValue(s.order, device));

  if (LAYOUT_TYPES.has(node.type)) {
    style.display =
      getResponsiveValue(s.display, device) ||
      (node.type === "grid" ? "grid" : "flex");
    if (!style.position) style.position = "relative";
    if (style.display === "flex" && !style.flexDirection) {
      style.flexDirection =
        getResponsiveValue(s.direction, device) ||
        (node.type === "row" ? "row" : "column");
    }
  }

  if (
    (Number(style.flexGrow) > 0 || (style.flexBasis && style.flexBasis !== "auto")) &&
    !style.width
  ) {
    style.width = "100%";
  }

  put("gridTemplateColumns", getResponsiveValue(s.gridTemplateColumns, device));
  put("gridTemplateRows", getResponsiveValue(s.gridTemplateRows, device));
  put("gridAutoColumns", getResponsiveValue(s.gridAutoColumns, device));
  put("gridAutoRows", getResponsiveValue(s.gridAutoRows, device));
  put("gridAutoFlow", getResponsiveValue(s.gridAutoFlow, device));
  put("gridColumn", getResponsiveValue(s.gridColumn, device));
  put("gridRow", getResponsiveValue(s.gridRow, device));

  const padding = combineBuilderSpacing(
    getResponsiveValue(s.padding, device),
    getResponsiveValue(s.stylePadding, device),
  );
  put("padding", builderSpacingCss(padding));
  const margin = combineBuilderSpacing(
    getResponsiveValue(s.margin, device),
    getResponsiveValue(s.styleMargin, device),
  );
  const expandedMargin = expandCanvasMarginShorthand(builderSpacingCss(margin));
  // Use longhand margin properties only; horizontalAlign below may override
  // left/right without conflicting with a margin shorthand during rerenders.
  put("marginTop", expandedMargin.top);
  put("marginRight", expandedMargin.right);
  put("marginBottom", expandedMargin.bottom);
  put("marginLeft", expandedMargin.left);

  const horizontalAlign = getResponsiveValue(s.horizontalAlign, device);
  if (horizontalAlign === "left") {
    style.marginLeft = "0px";
    style.marginRight = "auto";
  } else if (horizontalAlign === "center") {
    style.marginLeft = "auto";
    style.marginRight = "auto";
  } else if (horizontalAlign === "right") {
    style.marginLeft = "auto";
    style.marginRight = "0px";
  }

  put("color", getResponsiveScalar(s.color, device));
  put("mixBlendMode", s.blendMode);

  Object.assign(style, backgroundToCss(s.background, device));

  if (s.border) Object.assign(style, builderBorderToCss(s.border, device));

  put("boxShadow", s.boxShadow);
  put("opacity", s.opacity);
  put("zIndex", s.zIndex);
  put("overflow", s.overflow);

  if (s.position && s.position !== "default") {
    style.position = s.position;
  }

  put("top", getResponsiveValue(s.top, device));
  put("right", getResponsiveValue(s.right, device));
  put("bottom", getResponsiveValue(s.bottom, device));
  put("left", getResponsiveValue(s.left, device));

  // Motion > Sticky has priority over normal positioning controls.
  if (s.motion?.sticky) {
    const stickyOffset = `${Math.max(0, Number(s.motion.stickyOffset ?? 0) || 0)}px`;
    style.position = "sticky";
    if (s.motion.stickyPosition === "bottom") {
      style.bottom = stickyOffset;
      style.top = undefined;
    } else {
      style.top = stickyOffset;
      style.bottom = undefined;
    }
    if (style.zIndex === undefined) style.zIndex = 1000;
  } else if (style.position === "sticky") {
    if (style.top === undefined && style.bottom === undefined) style.top = "0px";
    if (style.zIndex === undefined) style.zIndex = 1000;
  }

  const typography = s.typography;

  if (typography) {
    put("fontFamily", typography.fontFamily);
    put("fontSize", getResponsiveValue(typography.fontSize, device));
    put("fontWeight", typography.fontWeight);
    put("lineHeight", typography.lineHeight);
    put("letterSpacing", typography.letterSpacing);
    put("wordSpacing", typography.wordSpacing);
    put("fontStyle", typography.fontStyle);
    put("textTransform", typography.textTransform);
    put("textDecoration", typography.textDecoration);
    put("textAlign", getResponsiveValue(typography.textAlign, device));
    put("textShadow", typography.textShadow);
    put("WebkitTextStroke", typography.textStroke);
  }

  if (s.transform) {
    style.transform = s.transform;
  } else if (s.transformSettings) {
    style.transform = builderTransformCss(s.transformSettings);
    style.transformOrigin = s.transformSettings.origin || "center center";
  }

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

  put("transition", s.transition);
  put("transitionDuration", s.transitionDuration);

  if (s.filters) {
    const filter = s.filters;
    const values = [
      filter.blur ? `blur(${filter.blur}px)` : "",
      filter.brightness !== undefined
        ? `brightness(${filter.brightness}%)`
        : "",
      filter.contrast !== undefined ? `contrast(${filter.contrast}%)` : "",
      filter.saturation !== undefined ? `saturate(${filter.saturation}%)` : "",
      filter.hue ? `hue-rotate(${filter.hue}deg)` : "",
      filter.grayscale ? `grayscale(${filter.grayscale}%)` : "",
      filter.sepia ? `sepia(${filter.sepia}%)` : "",
      filter.invert ? `invert(${filter.invert}%)` : "",
    ].filter(Boolean);

    if (values.length) {
      style.filter = values.join(" ");
    }
  }

  const hidden =
    (device === "desktop" && node.advanced?.hideOnDesktop) ||
    (device === "tablet" && node.advanced?.hideOnTablet) ||
    (device === "mobile" && node.advanced?.hideOnMobile);

  if (hidden || !node.enabled) {
    style.display = "none";
  }

  return style;
}

function getContainerChildrenStyle(
  node: BuilderNode,
  device: BuilderDevice,
): CSSProperties {
  const style = getNodeInlineStyle(node, device);
  const childrenStyle: CSSProperties = {
    // CONNECT_BUILDER_LAYOUT_DEFAULT_FLOW_V1
    display: style.display || (node.type === "grid" ? "grid" : "flex"),
    flexDirection: style.flexDirection || (node.type === "row" ? "row" : "column"),
    justifyContent: style.justifyContent,
    justifyItems: style.justifyItems,
    alignItems: style.alignItems,
    alignContent: style.alignContent,
    flexWrap: style.flexWrap,
    gap: style.gap,
    rowGap: style.rowGap,
    columnGap: style.columnGap,
    gridTemplateColumns: style.gridTemplateColumns,
    gridTemplateRows: style.gridTemplateRows,
    gridAutoColumns: style.gridAutoColumns,
    gridAutoRows: style.gridAutoRows,
    gridAutoFlow: style.gridAutoFlow,
  };
  // CONNECT_BUILDER_FLEX_ALIGNMENT_FILL_V1: only vertical Flex uses free height for main-axis distribution.
  if (childrenStyle.display === "flex" && String(childrenStyle.flexDirection || "column").startsWith("column")) {
    childrenStyle.height = "100%";
    childrenStyle.minHeight = "100%";
    childrenStyle.flex = "1 1 auto";
  }

  const responsiveProps = resolveBuilderProps(node.props, device);
  if (childrenStyle.display === "grid" && !childrenStyle.gridTemplateColumns) {
    const childCount = Math.max(1, Math.min(6, node.children?.length || 2));
    childrenStyle.gridTemplateColumns = `repeat(${childCount}, minmax(0, 1fr))`;
  }
  if (["section", "inner-section", "container"].includes(node.type) && responsiveProps.contentWidth !== "full") {
    childrenStyle.width = "100%";
    childrenStyle.maxWidth = String(responsiveProps.containerWidth || "1200px");
    childrenStyle.marginLeft = "auto";
    childrenStyle.marginRight = "auto";
  } else if (["section", "inner-section", "container"].includes(node.type)) {
    childrenStyle.width = "100%";
    childrenStyle.maxWidth = "none";
  }

  return childrenStyle;
}

function getContainerPreviewStyle(
  node: BuilderNode,
  device: BuilderDevice,
): CSSProperties {
  const style = getNodeInlineStyle(node, device);
  const previewLayoutDisplay = String(style.display || (node.type === "grid" ? "grid" : "flex"));
  const previewFlexDirection = String(style.flexDirection || (node.type === "row" ? "row" : "column"));
  // CONNECT_BUILDER_FLEX_ALIGNMENT_FILL_V1
  if (LAYOUT_TYPES.has(node.type) && previewLayoutDisplay === "flex" && previewFlexDirection.startsWith("column")) {
    style.height = style.height || "100%";
  }
  if (style.display !== "none") style.display = "block";
  style.minWidth = constrainCanvasMinWidth(style.minWidth);
  style.maxWidth = constrainCanvasMaxWidth(style.maxWidth);
  style.boxSizing = "border-box";
  // CONNECT_WIDGET_FLEX_DISPLAY_PARITY_V1
  // Flex alignment/gap controls need a flex formatting context on ordinary widgets too.
  if (
    !LAYOUT_TYPES.has(node.type) &&
    !style.display &&
    [style.flexDirection, style.justifyContent, style.alignItems, style.alignContent, style.flexWrap, style.gap, style.rowGap, style.columnGap]
      .some((value) => value !== undefined && value !== null && value !== "")
  ) {
    style.display = "flex";
  }

  return style;
}

function getCanvasWidthIndicator(
  node: BuilderNode,
  device: BuilderDevice,
  parentNode?: BuilderNode | null,
): { label: string; percentage: number | null } | null {
  if (!LAYOUT_TYPES.has(node.type)) return null;

  const style = getNodeInlineStyle(node, device);
  const widthMode = getWidthMode(node.advanced?.widthMode, device);
  const explicitWidth = String(style.width || style.flexBasis || '').trim();

  if (!parentNode) {
    const width = explicitWidth || (widthMode === 'inline' ? 'Auto' : '100%');
    const match = width.match(/^(\d+(?:\.\d+)?)%$/);
    return {
      label: width,
      percentage: match ? Math.max(0, Math.min(100, Number(match[1]))) : null,
    };
  }

  const parentStyle = getNodeInlineStyle(parentNode, device);
  const display = String(parentStyle.display || 'flex');
  const direction = String(parentStyle.flexDirection || (parentNode.type === 'row' ? 'row' : 'column'));
  const siblings = (parentNode.children || []).filter((child) => LAYOUT_TYPES.has(child.type));
  const count = Math.max(1, siblings.length);

  if (display === 'flex' && direction.startsWith('row')) {
    const widthValue = String(style.width || '').trim();
    const basisValue = String(style.flexBasis || '').trim();
    const growValue = Math.max(0, Number(style.flexGrow || 0));
    const isDefaultFullWidth = widthValue === '100%' && widthMode === 'default';
    const effectiveGrowValue = growValue > 0
      ? growValue
      : isDefaultFullWidth && !basisValue
        ? 1
        : 0;
    const explicitPercentageText = !isDefaultFullWidth && widthValue
      ? widthValue
      : growValue <= 0 && basisValue && basisValue !== '0%'
        ? basisValue
        : '';
    const explicitPercentage = explicitPercentageText.match(/^(\d+(?:\.\d+)?)%$/);
    if (explicitPercentage) {
      const percentage = Number(explicitPercentage[1]);
      return { label: `${Number(percentage.toFixed(2))}%`, percentage };
    }

    if (effectiveGrowValue > 0) {
      const totalGrow = siblings.reduce((total, sibling) => {
        const siblingStyle = getNodeInlineStyle(sibling, device);
        const siblingGrow = Math.max(0, Number(siblingStyle.flexGrow || 0));
        const siblingWidthValue = String(siblingStyle.width || '').trim();
        const siblingBasisValue = String(siblingStyle.flexBasis || '').trim();
        const siblingMode = getWidthMode(sibling.advanced?.widthMode, device);
        const siblingIsDefaultFullWidth = siblingWidthValue === '100%' && siblingMode === 'default';
        const effectiveSiblingGrow = siblingGrow > 0
          ? siblingGrow
          : siblingIsDefaultFullWidth && !siblingBasisValue
            ? 1
            : 0;
        return total + effectiveSiblingGrow;
      }, 0);
      const fixedPercentageTotal = siblings.reduce((total, sibling) => {
        const siblingStyle = getNodeInlineStyle(sibling, device);
        const siblingMode = getWidthMode(sibling.advanced?.widthMode, device);
        const siblingWidth = String(siblingStyle.width || '').trim();
        const siblingBasis = String(siblingStyle.flexBasis || '').trim();
        const defaultFullWidth = siblingWidth === '100%' && siblingMode === 'default';
        const percentageText = !defaultFullWidth && siblingWidth
          ? siblingWidth
          : Number(siblingStyle.flexGrow || 0) <= 0 && siblingBasis && siblingBasis !== '0%'
            ? siblingBasis
            : '';
        const match = percentageText.match(/^(\d+(?:\.\d+)?)%$/);
        return total + (match ? Number(match[1]) : 0);
      }, 0);
      if (totalGrow > 0) {
        const available = Math.max(0, 100 - fixedPercentageTotal);
        const percentage = available * effectiveGrowValue / totalGrow;
        return { label: `${Number(percentage.toFixed(2))}%`, percentage };
      }
    }

    const hasExplicitSize = Boolean(
      (widthValue && !isDefaultFullWidth) ||
      (basisValue && basisValue !== '0%') ||
      growValue > 0 ||
      widthMode === 'custom' ||
      widthMode === 'full' ||
      widthMode === 'inline',
    );
    if (!hasExplicitSize) {
      const percentage = 100 / count;
      return { label: `${Number(percentage.toFixed(2))}%`, percentage };
    }
  }

  if (display === "grid") {
    const columns = String(parentStyle.gridTemplateColumns || "").trim();
    const repeatMatch = columns.match(/^repeat\(\s*(\d+)\s*,\s*(.+)\)$/i);
    let tracks: string[] = [];
    if (repeatMatch) {
      const repeatedTrack = repeatMatch[2].trim();
      tracks = Array.from({ length: Math.max(1, Number(repeatMatch[1])) }, () => repeatedTrack);
    } else {
      tracks = columns.match(/minmax\(\s*0\s*,\s*[^)]+\)|[^\s]+/gi) || [];
    }

    const childIndex = siblings.findIndex((sibling) => sibling.id === node.id);
    if (tracks.length > 0 && childIndex >= 0) {
      const selectedTrack = tracks[childIndex % tracks.length];
      const trackMatch = selectedTrack.match(/minmax\(\s*0\s*,\s*([^)]+)\s*\)/i);
      const trackValue = String(trackMatch?.[1] || selectedTrack).trim();
      const fixedPercentageTotal = tracks.reduce((total, track) => {
        const match = track.match(/minmax\(\s*0\s*,\s*(\d+(?:\.\d+)?)%\s*\)/i);
        return total + (match ? Number(match[1]) : 0);
      }, 0);
      const frWeights = tracks.map((track) => {
        const match = track.match(/minmax\(\s*0\s*,\s*([\d.]+)fr\s*\)/i);
        return Number(match?.[1] || 0);
      });
      const totalFr = frWeights.reduce((total, weight) => total + weight, 0);
      const percentageMatch = trackValue.match(/^(\d+(?:\.\d+)?)%$/);
      if (percentageMatch) {
        const percentage = Number(percentageMatch[1]);
        return { label: `${Number(percentage.toFixed(2))}%`, percentage };
      }
      const frMatch = trackValue.match(/^([\d.]+)fr$/i);
      if (frMatch && totalFr > 0) {
        const hasFixedNonPercent = tracks.some((track) =>
          /minmax\(\s*0\s*,\s*[^)]+\)/i.test(track) &&
          !/minmax\(\s*0\s*,\s*(?:[\d.]+%|[\d.]+fr)\s*\)/i.test(track),
        );
        if (!hasFixedNonPercent) {
          const percentage = Math.max(0, 100 - fixedPercentageTotal) * Number(frMatch[1]) / totalFr;
          return { label: `${Number(percentage.toFixed(2))}%`, percentage };
        }
      }
      return { label: trackValue, percentage: null };
    }

    const explicitPercentage = explicitWidth.match(/^(\d+(?:\.\d+)?)%$/);
    if (explicitPercentage) {
      const percentage = Number(explicitPercentage[1]);
      return { label: `${Number(percentage.toFixed(2))}%`, percentage };
    }
  }
  if (display === 'flex' && direction.startsWith('column')) {
    const width = explicitWidth || '100%';
    const match = width.match(/^(\d+(?:\.\d+)?)%$/);
    return { label: width, percentage: match ? Number(match[1]) : null };
  }

  const width = explicitWidth || '100%';
  const match = width.match(/^(\d+(?:\.\d+)?)%$/);
  return { label: width, percentage: match ? Number(match[1]) : null };
}

function getCanvasHeightIndicator(
  node: BuilderNode,
  device: BuilderDevice,
): { label: string; percentage: number | null } | null {
  if (!LAYOUT_TYPES.has(node.type)) return null;

  const style = getNodeInlineStyle(node, device);
  const rawHeight = String(style.height ?? "").trim();
  const rawMinHeight = String(style.minHeight ?? "").trim();
  const isAuto = !rawHeight || rawHeight.toLowerCase() === "auto";
  const label = isAuto
    ? rawMinHeight
      ? `Auto Â· min ${rawMinHeight}`
      : "Auto"
    : rawHeight;
  const percentageMatch = rawHeight.match(/^(\d+(?:\.\d+)?)%$/);

  return {
    label,
    percentage: percentageMatch
      ? Math.max(0, Math.min(100, Number(percentageMatch[1])))
      : null,
  };
}
function getGapAdjustedFlexBasis(
  parentNode: BuilderNode,
  device: BuilderDevice,
  parentStyle: CSSProperties,
  basisValue: string,
): string | null {
  const basisMatch = basisValue.trim().match(/^(\d+(?:\.\d+)?)%$/);
  if (!basisMatch) return null;

  // A wrapped Flex row has different gaps on each line, so use normal Flex
  // shrinking there. The exact percentage math applies to a single row.
  if (String(parentStyle.flexWrap || "nowrap") !== "nowrap") return null;

  const flowSiblings = (parentNode.children || []).filter((sibling) => {
    if (sibling.enabled === false) return false;
    return getNodeInlineStyle(sibling, device).display !== "none";
  });
  const gapText = String(parentStyle.columnGap || parentStyle.gap || "0px").trim();
  const gapMatch = gapText.match(/^(-?(?:\d+\.?\d*|\.\d+))(px|rem|em|vw|vh|%)$/i);
  if (!gapMatch) return null;

  // Only use fixed percentage bases when all explicit percentages fit inside
  // the row. An over-constrained row keeps the browser's normal shrink rules.
  const totalExplicitPercent = flowSiblings.reduce((total, sibling) => {
    const siblingStyle = getNodeInlineStyle(sibling, device);
    const siblingMode = getWidthMode(sibling.advanced?.widthMode, device);
    const siblingWidth = String(siblingStyle.width || "").trim();
    const siblingBasis = String(siblingStyle.flexBasis || "").trim();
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
  const gapNumber = Number(gapMatch[1]);
  const totalGap = Math.max(0, gapNumber) * Math.max(0, flowSiblings.length - 1);
  const reduction = totalGap * percentage / 100;
  if (reduction <= 0.00001) return String(percentage) + "%";

  const cleanReduction = Number(reduction.toFixed(4)).toString();
  return "calc(" + percentage + "% - " + cleanReduction + gapMatch[2] + ")";
}



function getCanvasFlexItemStyle(
  node: BuilderNode,
  device: BuilderDevice,
  parentNode?: BuilderNode | null,
): CSSProperties {
  const style = getNodeInlineStyle(node, device);
  const widthMode = getWidthMode(node.advanced?.widthMode, device);
  const widthValue = String(style.width || "").trim();
  const basisValue = String(style.flexBasis || "").trim();
  const isAutoWidth = !widthValue || widthValue.toLowerCase() === "auto";
  const isDefaultFullWidth = widthValue === "100%" && widthMode === "default";
  const hasExplicitWidth = Boolean(
    (!isAutoWidth && !isDefaultFullWidth) ||
    (widthMode === "custom" && !isAutoWidth) ||
    widthMode === "full" ||
    widthMode === "inline",
  );
  const hasExplicitBasis = Boolean(
    basisValue && basisValue !== "0%" && basisValue.toLowerCase() !== "auto",
  );
  const hasExplicitSize = hasExplicitWidth || hasExplicitBasis;
  const isLayoutNode = LAYOUT_TYPES.has(node.type);
  const rightMargin = String(style.marginRight ?? "0px").trim();
  const leftMargin = String(style.marginLeft ?? "0px").trim();
  const isZeroMargin = (value: string | undefined) =>
    !value || /^(?:[+-]?0+(?:\.0+)?)(?:px|rem|em|vw|vh|%)?$/i.test(value.trim());
  const layoutWidthText = String(widthValue || basisValue).trim().toLowerCase();
  const hasFixedExplicitLayoutWidth = Boolean(
    isLayoutNode &&
    hasExplicitSize &&
    layoutWidthText &&
    !["auto", "100%", "fit-content", "max-content", "min-content"].includes(layoutWidthText) &&
    !/^[-+]?(?:\d+\.?\d*|\.\d+)%$/.test(layoutWidthText),
  );
  const centerFixedLayout = Boolean(
    !parentNode &&
    ["section", "inner-section", "container"].includes(node.type) &&
    hasFixedExplicitLayoutWidth &&
    isZeroMargin(leftMargin) &&
    isZeroMargin(rightMargin),
  );
  const result: CSSProperties = {
    width: style.width,
    minWidth: constrainCanvasMinWidth(style.minWidth),
    // Fixed widths are design values, not permission to overflow the current
    // viewport. Keep the requested width when it fits; clamp only when the
    // parent preview/page is narrower (Tablet/Mobile or a narrow editor pane).
    maxWidth: hasFixedExplicitLayoutWidth
      ? constrainCanvasMaxWidth(style.maxWidth || widthValue || basisValue)
      : constrainCanvasMaxWidth(style.maxWidth),
    flexGrow: style.flexGrow,
    flexShrink: style.flexShrink,
    flexBasis: style.flexBasis,
    order: style.order,
    alignSelf: style.alignSelf,
    justifySelf: style.justifySelf,
    gridColumn: style.gridColumn,
    gridRow: style.gridRow,
    // Keep margin values as longhands on the sortable outer node. React warns
    // when margin shorthand and marginLeft/marginRight are mixed on rerender.
    marginTop: style.marginTop,
    marginRight: centerFixedLayout ? "auto" : style.marginRight,
    marginBottom: style.marginBottom,
    marginLeft: centerFixedLayout ? "auto" : style.marginLeft,
    boxSizing: "border-box",
  };

  if (node.type === "social-icons") {
    const socialProps = resolveBuilderProps(node.props, device);
    const socialHorizontal = String(socialProps.horizontalAlignment || socialProps.alignment || "inherit");
    const socialVertical = String(socialProps.verticalAlignment || "inherit");
    if (socialHorizontal === "left") {
      result.marginLeft = "0px";
      result.marginRight = "auto";
    } else if (socialHorizontal === "center") {
      result.marginLeft = "auto";
      result.marginRight = "auto";
    } else if (socialHorizontal === "right") {
      result.marginLeft = "auto";
      result.marginRight = "0px";
    }
    if (socialVertical === "top") {
      result.marginTop = "0px";
      result.marginBottom = "auto";
    } else if (socialVertical === "center") {
      result.marginTop = "auto";
      result.marginBottom = "auto";
    } else if (socialVertical === "bottom") {
      result.marginTop = "auto";
      result.marginBottom = "0px";
    }
  }

  if (parentNode && isLayoutNode) {
    result.position = style.position || "relative";
    result.top = style.top;
    result.right = style.right;
    result.bottom = style.bottom;
    result.left = style.left;
    result.zIndex = style.zIndex;
  }

  if (style.position === "sticky") {
    result.position = "sticky";
    result.top = style.top ?? "0px";
    result.bottom = style.bottom;
    result.zIndex = Number(style.zIndex ?? 1000);
    result.alignSelf = "stretch";
  }

  if (!parentNode) return result;

  const parentStyle = getNodeInlineStyle(parentNode, device);
  const parentDisplay = String(parentStyle.display || "flex");
  const parentDirection = String(
    parentStyle.flexDirection || (parentNode.type === "row" ? "row" : "column"),
  );
  const parentAlignItems = String(parentStyle.alignItems || "stretch");
  const isLayoutChild = LAYOUT_TYPES.has(node.type);

  // CONNECT_BUILDER_PERCENT_FLEX_BASIS_V1
  // The percentage width is calculated against the usable Row width after
  // reserving all gaps. This prevents 25% + 75% + gap from overflowing/shrinking.
  if (parentDisplay === "flex" && parentDirection.startsWith("row") && isLayoutChild) {
    if (hasExplicitSize) {
      const basis = hasExplicitBasis ? basisValue : widthValue;
      const gapAdjustedBasis = getGapAdjustedFlexBasis(parentNode, device, parentStyle, basis);
      const flexBasis = gapAdjustedBasis || basis;
      const flexGrow = Number(style.flexGrow ?? 0);
      const flexShrink = gapAdjustedBasis !== null ? 0 : Number(style.flexShrink ?? 0);
      result.width = undefined;
      result.flexBasis = flexBasis;
      result.flexGrow = Number.isFinite(flexGrow) && flexGrow >= 0 ? flexGrow : 0;
      result.flexShrink = Number.isFinite(flexShrink) && flexShrink >= 0 ? flexShrink : 0;
      result.minWidth = constrainCanvasMinWidth(style.minWidth);
      result.maxWidth = constrainCanvasMaxWidth(
        style.maxWidth || (hasExplicitBasis ? basisValue : widthValue),
      );
    } else {
      const grow = Number(style.flexGrow);
      const shrink = Number(style.flexShrink);
      result.width = undefined;
      result.flexBasis = basisValue || "0%";
      result.flexGrow = Number.isFinite(grow) && grow >= 0 && style.flexGrow !== undefined ? grow : 1;
      result.flexShrink = Number.isFinite(shrink) && shrink >= 0 && style.flexShrink !== undefined ? shrink : 1;
      result.minWidth = "0";
      result.maxWidth = constrainCanvasMaxWidth(style.maxWidth);
    }
    return result;
  }

  // Block stacks all child boxes. Default widgets stretch as well; explicitly
  // configured widget widths continue to be respected.
  if (parentDisplay === "block") {
    if (isLayoutChild || !hasExplicitSize) {
      result.width = "100%";
      result.flexGrow = isLayoutChild ? 0 : style.flexGrow;
      result.flexShrink = isLayoutChild ? 1 : style.flexShrink;
      result.flexBasis = isLayoutChild ? "100%" : style.flexBasis;
      result.minWidth = "0";
      result.maxWidth = "100%";
      result.alignSelf = "stretch";
    }
    return result;
  }

  // CONNECT_BUILDER_FLEX_ALIGNMENT_FILL_V1
  // In a vertical Flex parent, stretch is the only alignment that should force default children to 100% width.
  if (parentDisplay === "flex" && parentDirection.startsWith("column")) {
    if (!hasExplicitSize) {
      if (parentAlignItems === "stretch") {
        result.width = "100%";
        result.minWidth = "0";
        result.maxWidth = "100%";
        result.alignSelf = "stretch";
      } else {
        // Let the parent Align Items setting position an intrinsically sized default child.
        result.width = undefined;
        result.minWidth = "0";
        result.maxWidth = constrainCanvasMaxWidth(style.maxWidth);
        result.alignSelf = style.alignSelf;
      }
      result.flexGrow = style.flexGrow ?? 0;
      result.flexShrink = style.flexShrink ?? 1;
      result.flexBasis = style.flexBasis || "auto";
    }
    return result;
  }

  // Grid retains its original stretch-by-default behavior.
  if (parentDisplay === "grid" && !hasExplicitSize) {
    result.width = "100%";
    result.minWidth = "0";
    result.maxWidth = "100%";
    result.alignSelf = "stretch";
  }

  return result;
}
function constrainCanvasMaxWidth(value: CSSProperties["maxWidth"]): CSSProperties["maxWidth"] {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return `min(100%, ${value}px)`;
  }
  if (typeof value !== "string" || !value.trim()) return "100%";
  const normalized = value.trim();
  if (/^(none|auto|fit-content|max-content|min-content|stretch|initial|inherit|unset)$/i.test(normalized)) {
    return "100%";
  }
  return `min(100%, ${normalized})`;
}

function constrainCanvasMinWidth(value: CSSProperties["minWidth"]): CSSProperties["minWidth"] {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return `min(100%, ${value}px)`;
  }
  if (typeof value !== "string" || !value.trim()) return "0";
  const normalized = value.trim();
  if (/^(none|auto|fit-content|max-content|min-content|stretch|initial|inherit|unset)$/i.test(normalized)) {
    return "0";
  }
  return `min(100%, ${normalized})`;
}

/* -------------------------------------------------------
   Reusable Inspector Controls
------------------------------------------------------- */

function Field({ label, children }: { label: string; children: ReactNode }) {
  const isCheckboxField = Children.toArray(children).some(
    (child) =>
      isValidElement(child) &&
      child.type === "input" &&
      (child.props as { type?: string }).type === "checkbox",
  );

  return (
    <label
      className={styles.fieldLabel}
      style={{
        display: "flex",
        flexDirection: isCheckboxField ? "row" : "column",
        alignItems: isCheckboxField ? "center" : "stretch",
        gap: 6,
        marginBottom: 13,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        flexWrap: isCheckboxField ? "nowrap" : undefined,
        alignContent: isCheckboxField ? "center" : undefined,
      }}
    >
      <span
        style={{
          color: "#334155",
          fontSize: 12,
          fontWeight: 600,
          ...(isCheckboxField ? { minWidth: 0, flex: "0 1 auto" } : {}),
        }}
      >
        {label}
      </span>
      {children}
    </label>
  );
}

function TextControl({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  list,
  onFocus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "number" | "url";
  list?: string;
  onFocus?: () => void;
}) {
  return (
    <Field label={label}>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        list={list}
        onFocus={onFocus}
        onChange={(event) => onChange(event.target.value)}
        style={CONTROL_STYLE}
      />
    </Field>
  );
}

function ColorControl({
  label,
  value,
  onChange,
  allowGlobalTokens = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowGlobalTokens?: boolean;
}) {
  const globalColors = useContext(BuilderGlobalColorsContext);
  const globalTokenId = value.match(/^var\(--builder-color-([a-zA-Z0-9_-]+)\)$/)?.[1];
  const resolvedColor =
    (globalTokenId
      ? globalColors.find((item) => item.id === globalTokenId)?.value
      : undefined) || value || "#000000";

  return (
    <Field label={label}>
      {allowGlobalTokens && globalColors.length > 0 ? (
        <select
          aria-label={`${label} global color`}
          value={globalTokenId || ""}
          onChange={(event) => {
            if (event.target.value) onChange(`var(--builder-color-${event.target.value})`);
          }}
          style={{ ...CONTROL_STYLE, marginBottom: 8 }}
        >
          <option value="">Use global color...</option>
          {globalColors.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
      ) : null}
      <BuilderColorPicker label={label} value={resolvedColor} onChange={onChange} />
    </Field>
  );
}

function SelectControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{
    label: string;
    value: string;
  }>;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={CONTROL_STYLE}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

type CssMeasureUnit = "px" | "%" | "em" | "rem" | "vw" | "vh" | "auto" | "custom" | "unitless";

function readCssMeasure(
  value: string,
  allowUnitless = false,
): { number: string; unit: CssMeasureUnit } {
  const raw = value.trim();
  if (!raw) return { number: "", unit: allowUnitless ? "unitless" : "px" };
  if (raw.toLowerCase() === "auto") return { number: "", unit: "auto" };

  const match = raw.match(/^(-?(?:\d+\.?\d*|\.\d+))\s*(px|%|em|rem|vw|vh)$/i);
  if (match) {
    return { number: match[1], unit: match[2].toLowerCase() as CssMeasureUnit };
  }

  // Historical numeric line-height values such as 1.4 stay unitless.
  if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(raw)) {
    return { number: raw, unit: allowUnitless ? "unitless" : "px" };
  }

  return { number: raw, unit: "custom" };
}

function UnitControl({
  label,
  value,
  onChange,
  placeholder = "0",
  allowAuto = true,
  allowUnitless = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  allowAuto?: boolean;
  allowUnitless?: boolean;
}) {
  const parsed = readCssMeasure(value, allowUnitless);
  const [emptyUnit, setEmptyUnit] = useState<CssMeasureUnit>("px");
  const [manualUnit, setManualUnit] = useState<CssMeasureUnit | null>(null);

  const selectedUnit = manualUnit || (value.trim() ? parsed.unit : emptyUnit);
  const units: CssMeasureUnit[] = [
    "px",
    "%",
    "rem",
    "em",
    "vw",
    "vh",
    ...(allowUnitless ? ["unitless" as const] : []),
    ...(allowAuto ? ["auto" as const] : []),
    "custom",
  ];

  const changeUnit = (nextUnit: CssMeasureUnit) => {
    setEmptyUnit(nextUnit);
    setManualUnit(nextUnit);
    if (nextUnit === "auto") {
      onChange("auto");
      return;
    }
    if (nextUnit === "custom") {
      // Auto is a sizing mode, not a numeric CSS expression. Clear it so the
      // Custom text field becomes editable immediately instead of calc(auto).
      // Existing numeric units are wrapped so the input stays in Custom mode.
      const currentValue = value.trim();
      const nextValue =
        selectedUnit === "auto" || currentValue.toLowerCase() === "auto"
          ? ""
          : selectedUnit === "custom"
            ? currentValue
            : currentValue
              ? `calc(${currentValue})`
              : "";
      onChange(nextValue);
      return;
    }
    if (nextUnit === "unitless") {
      onChange(parsed.number || "");
      return;
    }

    const numeric = selectedUnit === "auto" || selectedUnit === "custom"
      ? ""
      : parsed.number;
    onChange(numeric ? `${numeric}${nextUnit}` : "");
  };

  const emitChange = (nextValue: string) => {
    const nextUnit = nextValue.trim()
      ? readCssMeasure(nextValue, allowUnitless).unit
      : value.trim()
        ? parsed.unit
        : emptyUnit;
    setEmptyUnit(nextUnit);
    onChange(nextValue);
  };

  const isCustom = selectedUnit === "custom";
  const isAuto = selectedUnit === "auto";
  const displayValue = isCustom
    ? (value.trim().toLowerCase() === "auto" ? "" : value)
    : isAuto
      ? "auto"
      : parsed.number;

  return (
    <Field label={label}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) 82px",
          gap: 5,
          minWidth: 0,
        }}
      >
        <input
          type={isCustom || isAuto ? "text" : "number"}
          inputMode={isCustom ? "text" : "decimal"}
          value={displayValue}
          disabled={isAuto}
          placeholder={isCustom ? "calc(100% - 20px)" : placeholder.replace(/(px|%|em|rem|vw|vh)$/i, "")}
          onChange={(event) => {
            const next = event.target.value;
            if (isCustom || selectedUnit === "unitless") {
              emitChange(next);
            } else if (!isAuto) {
              emitChange(next ? `${next}${selectedUnit}` : "");
            }
          }}
          style={{ ...CONTROL_STYLE, minWidth: 0, opacity: isAuto ? 0.6 : 1 }}
          aria-label={`${label} value`}
        />
        <select
          value={selectedUnit}
          onChange={(event) => changeUnit(event.target.value as CssMeasureUnit)}
          style={{ ...CONTROL_STYLE, minWidth: 0, padding: "7px 5px" }}
          aria-label={`${label} unit`}
        >
          {units.map((unit) => (
            <option key={unit} value={unit}>
              {unit === "custom" ? "Custom" : unit === "unitless" ? "Unitless" : unit}
            </option>
          ))}
        </select>
      </div>
    </Field>
  );
}


function BorderWidthControls({
  border,
  onChange,
}: {
  border: BuilderBorder;
  onChange: (patch: Partial<BuilderBorder>) => void;
}) {
  const sides = ["top", "right", "bottom", "left"] as const;
  const readWidth = (side: (typeof sides)[number]) => {
    const sideValue = border[`${side}Width` as keyof BuilderBorder];
    if (typeof sideValue === "string") return sideValue;
    return border.width || (border.style && border.style !== "none" ? "1px" : "0px");
  };
  const widths = sides.map(readWidth);
  const linked = border.linked ?? widths.every((value) => value === widths[0]);

  const updateSide = (side: (typeof sides)[number], value: string) => {
    if (linked) {
      onChange({
        linked: true,
        width: value,
        topWidth: value,
        rightWidth: value,
        bottomWidth: value,
        leftWidth: value,
      });
    } else {
      onChange({ [`${side}Width`]: value, linked: false } as Partial<BuilderBorder>);
    }
  };

  const toggleLinked = () => {
    if (linked) {
      onChange({
        linked: false,
        topWidth: readWidth("top"),
        rightWidth: readWidth("right"),
        bottomWidth: readWidth("bottom"),
        leftWidth: readWidth("left"),
      });
      return;
    }
    const commonWidth = readWidth("top");
    onChange({
      linked: true,
      width: commonWidth,
      topWidth: commonWidth,
      rightWidth: commonWidth,
      bottomWidth: commonWidth,
      leftWidth: commonWidth,
    });
  };

  return (
    <div style={{ marginBottom: 13, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 7 }}>
        <span style={{ color: "#334155", fontSize: 12, fontWeight: 600 }}>Border Width</span>
        <button
          type="button"
          onClick={toggleLinked}
          aria-pressed={linked}
          title={linked ? "Unlink border sides" : "Link all border sides"}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            border: `1px solid ${linked ? "#93c5fd" : "#cbd5e1"}`,
            borderRadius: 6,
            background: linked ? "#eff6ff" : "#fff",
            color: linked ? "#1d4ed8" : "#475569",
            padding: "5px 8px",
            fontSize: 11,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {linked ? <Link2 size={13} /> : <Unlink size={13} />}
          {linked ? "Linked" : "Unlinked"}
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0 10px" }}>
        <UnitControl label="Top" value={readWidth("top")} onChange={(value) => updateSide("top", value)} allowAuto={false} />
        <UnitControl label="Right" value={readWidth("right")} onChange={(value) => updateSide("right", value)} allowAuto={false} />
        <UnitControl label="Bottom" value={readWidth("bottom")} onChange={(value) => updateSide("bottom", value)} allowAuto={false} />
        <UnitControl label="Left" value={readWidth("left")} onChange={(value) => updateSide("left", value)} allowAuto={false} />
      </div>
      <p style={{ margin: "-3px 0 0", color: "#64748b", fontSize: 10, lineHeight: 1.4 }}>
        {linked ? "All four sides change together. Unlink to set each side separately." : "Each side has its own width. Link to apply one width to all sides."}
      </p>
    </div>
  );
}


function BorderRadiusControls({
  border,
  device,
  onChange,
}: {
  border: BuilderBorder;
  device: BuilderDevice;
  onChange: (patch: Partial<BuilderBorder>) => void;
}) {
  const corners = [
    ["topLeftRadius", "Top Left"],
    ["topRightRadius", "Top Right"],
    ["bottomRightRadius", "Bottom Right"],
    ["bottomLeftRadius", "Bottom Left"],
  ] as const;
  type CornerKey = (typeof corners)[number][0];
  const asResponsive = (value: ResponsiveValue<string> | string | undefined): ResponsiveValue<string> =>
    typeof value === "string" ? { desktop: value } : value || {};
  const sharedRadius = String(getResponsiveValue(border.radius, device) ?? "0px");
  const readCorner = (key: CornerKey) =>
    String(getResponsiveValue(border[key], device) ?? sharedRadius);
  const values = corners.map(([key]) => readCorner(key));
  const linked = border.radiusLinked ?? values.every((value) => value === values[0]);

  const writeAll = (value: string, nextLinked: boolean) => {
    const patch: Partial<BuilderBorder> = {
      radius: { ...asResponsive(border.radius), [device]: value },
      radiusLinked: nextLinked,
    };
    for (const [key] of corners) {
      patch[key] = { ...asResponsive(border[key]), [device]: value };
    }
    onChange(patch);
  };

  const updateCorner = (key: CornerKey, value: string) => {
    if (linked) {
      writeAll(value, true);
      return;
    }
    onChange({
      [key]: { ...asResponsive(border[key]), [device]: value },
      radiusLinked: false,
    } as Partial<BuilderBorder>);
  };

  const toggleLinked = () => {
    if (linked) {
      const patch: Partial<BuilderBorder> = { radiusLinked: false };
      for (const [key] of corners) {
        patch[key] = { ...asResponsive(border[key]), [device]: readCorner(key) };
      }
      onChange(patch);
      return;
    }
    writeAll(readCorner("topLeftRadius"), true);
  };

  return (
    <div style={{ marginBottom: 13, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 7 }}>
        <span style={{ color: "#334155", fontSize: 12, fontWeight: 600 }}>Border Radius</span>
        <button
          type="button"
          onClick={toggleLinked}
          aria-pressed={linked}
          title={linked ? "Unlink border radius corners" : "Link all border radius corners"}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            border: `1px solid ${linked ? "#93c5fd" : "#cbd5e1"}`,
            borderRadius: 6,
            background: linked ? "#eff6ff" : "#fff",
            color: linked ? "#1d4ed8" : "#475569",
            padding: "5px 8px",
            fontSize: 11,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {linked ? <Link2 size={13} /> : <Unlink size={13} />}
          {linked ? "Linked" : "Unlinked"}
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0 10px" }}>
        {corners.map(([key, label]) => (
          <UnitControl
            key={key}
            label={label}
            value={readCorner(key)}
            onChange={(value) => updateCorner(key, value)}
            allowAuto={false}
          />
        ))}
      </div>
      <p style={{ margin: "-3px 0 0", color: "#64748b", fontSize: 10, lineHeight: 1.4 }}>
        {linked ? "All four corners change together. Unlink to set each corner separately." : "Each corner has its own radius. Link to apply one radius to all corners."}
      </p>
    </div>
  );
}


function RangeUnitControl({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  const parsed = readCssMeasure(value, false);
  const unit = parsed.unit === "custom" || parsed.unit === "auto" ? "px" : parsed.unit;
  const numeric = Number(parsed.number || 0);
  const rangeValue = Math.max(min, Math.min(max, Number.isFinite(numeric) ? numeric : 0));
  return (
    <Field label={label}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 82px", gap: 10, alignItems: "center", minWidth: 0 }}>
        <input
          aria-label={`${label} slider`}
          type="range"
          min={min}
          max={max}
          step={step}
          value={rangeValue}
          onChange={(event) => onChange(`${event.target.value}${unit}`)}
          style={{ width: "100%", minWidth: 0, accentColor: "#3984e8", cursor: "pointer" }}
        />
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", gap: 4 }}>
          <input
            aria-label={`${label} value`}
            type="number"
            min={min}
            max={max}
            step={step}
            value={parsed.number}
            onChange={(event) => onChange(event.target.value ? `${event.target.value}${unit}` : "")}
            style={{ ...CONTROL_STYLE, width: "100%", minWidth: 0, padding: "7px 6px" }}
          />
          <span style={{ color: "#64748b", fontSize: 11 }}>{unit}</span>
        </div>
      </div>
    </Field>
  );
}
function SegmentedControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{
    label: string;
    value: string;
    title?: string;
    icon?: string;
  }>;
  onChange: (value: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        marginBottom: 13,
        minWidth: 0,
      }}
    >
      <span
        style={{
          color: "#334155",
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        {label}
      </span>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 4,
          padding: 3,
          background: "#f1f5f9",
          border: "1px solid #e2e8f0",
          borderRadius: 6,
        }}
      >
        {options.map((option) => {
          const active = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              aria-label={option.title || option.label}
              title={option.title || option.label}
              onClick={() => onChange(option.value)}
              style={{
                flex: "1 1 auto",
                minWidth: option.icon ? 36 : 42,
                minHeight: 34,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                border: active ? "1px solid #3984e8" : "1px solid transparent",
                borderRadius: 4,
                padding: option.icon ? "7px" : "7px 8px",
                background: active ? "#fff" : "transparent",
                color: active ? "#2164c5" : "#475569",
                fontSize: 11,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
              }}
            >
              {option.icon && themeIcons[option.icon] ? (
                (() => {
                  const OptionIcon = themeIcons[option.icon!];
                  return <OptionIcon size={16} aria-hidden="true" />;
                })()
              ) : (
                option.label
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SpacingControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: BuilderSpacing;
  onChange: (value: BuilderSpacing) => void;
}) {
  const spacing: BuilderSpacing = {
    top: value?.top ?? "0px",
    right: value?.right ?? "0px",
    bottom: value?.bottom ?? "0px",
    left: value?.left ?? "0px",
    unit: value?.unit || "px",
    linked: value?.linked !== false,
  };

  const updateSide = (
    side: "top" | "right" | "bottom" | "left",
    nextValue: string,
  ) => {
    if (spacing.linked) {
      onChange({
        ...spacing,
        top: nextValue,
        right: nextValue,
        bottom: nextValue,
        left: nextValue,
      });
      return;
    }

    onChange({
      ...spacing,
      [side]: nextValue,
    });
  };

  return (
    <div style={{ marginBottom: 15 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 7,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: "#334155",
          }}
        >
          {label}
        </span>

        <div style={{ display: "flex", gap: 5 }}>
          <select
            aria-label={`${label} unit`}
            value={spacing.unit || "px"}
            onChange={(event) => {
              const unit = event.target.value as BuilderSpacing["unit"];
              const nextSides = Object.fromEntries(
                (["top", "right", "bottom", "left"] as const).map((side) => {
                  const current = spacing[side] || "0";
                  if (unit === "auto") return [side, "auto"];
                  if (unit === "custom") {
                    // Keep the existing CSS length/expression as-is. Auto is
                    // not a useful starting point for a custom expression.
                    return [side, current.trim().toLowerCase() === "auto" ? "0" : current];
                  }
                  // Switching back from Auto must produce a valid numeric
                  // value instead of accidentally creating "auto%" / "autoem".
                  const numeric = current.trim().toLowerCase() === "auto"
                    ? "0"
                    : current.replace(/\s*(px|%|em|rem|vw|vh)$/i, "");
                  return [side, numeric || "0"];
                }),
              ) as Pick<BuilderSpacing, "top" | "right" | "bottom" | "left">;
              onChange({ ...spacing, ...nextSides, unit });
            }}
            style={{ ...CONTROL_STYLE, width: 82, padding: "4px 6px" }}
          >
            {["px", "%", "rem", "em", "vw", "vh", ...(label.toLowerCase().includes("padding") ? [] : ["auto"]), "custom"].map((unit) => (
              <option key={unit} value={unit}>{unit === "custom" ? "Custom" : unit}</option>
            ))}
          </select>
          <button
            type="button"
            title={spacing.linked ? "Unlink values" : "Link all values"}
            onClick={() =>
              onChange({
                ...spacing,
                linked: !spacing.linked,
              })
            }
            style={{
              ...BUTTON_STYLE,
              padding: "4px 7px",
              color: spacing.linked ? "#2164c5" : "#64748b",
              borderColor: spacing.linked ? "#3984e8" : "#cbd5e1",
            }}
          >
            {spacing.linked ? <Link2 size={13} /> : <Unlink size={13} />}
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 5,
        }}
      >
        {(
          [
            ["top", "Top"],
            ["right", "Right"],
            ["bottom", "Bottom"],
            ["left", "Left"],
          ] as const
        ).map(([side, sideLabel]) => (
          <label
            key={side}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontSize: 10,
                textAlign: "center",
                color: "#64748b",
              }}
            >
              {sideLabel}
            </span>

            <input
              type={spacing.unit === "custom" ? "text" : "text"}
              value={spacing[side] || ""}
              placeholder={spacing.unit === "custom" ? "calc(...)" : "0"}
              onChange={(event) => updateSide(side, event.target.value)}
              aria-label={`${label} ${sideLabel}`}
              style={{
                ...CONTROL_STYLE,
                padding: "7px 4px",
                textAlign: "center",
                fontSize: 11,
              }}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

function StyleStateTabs({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={`${label} style state`}
      style={{
        display: "flex",
        borderBottom: "1px solid #e2e8f0",
        marginBottom: 12,
        minWidth: 0,
      }}
    >
      {options.map((option) => {
        const active = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            style={{
              flex: "1 1 0",
              minWidth: 0,
              padding: "8px 6px",
              border: 0,
              borderBottom: active ? "2px solid #3984e8" : "2px solid transparent",
              marginBottom: -1,
              background: "transparent",
              color: active ? "#0c2f55" : "#64748b",
              fontSize: 12,
              fontWeight: active ? 700 : 500,
              cursor: "pointer",
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function ControlGroup({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      style={{
        borderBottom: "1px solid #e2e8f0",
        paddingBottom: 10,
        marginBottom: 12,
      }}
    >
      <summary
        style={{
          cursor: "pointer",
          fontSize: 13,
          fontWeight: 700,
          color: "#0c2f55",
          padding: "8px 0",
          userSelect: "none",
        }}
      >
        {title}
      </summary>

      <div style={{ paddingTop: 9 }}>{children}</div>
    </details>
  );
}

/* -------------------------------------------------------
   Canvas Preview
------------------------------------------------------- */

// BUILDER_LIST_LAYOUT_V6_2
// BUILDER_ICON_SOCIAL_GAP_V6_4
// BUILDER_GAP_CONFLICT_FIX_V7
// BUILDER_GAP_DISPLAY_CONFLICT_V7_2
// BUILDER_SOCIAL_ICONS_LAYOUT_BRANDS_V8
// BUILDER_SOCIAL_ALIGNMENT_CONTAINER_V11
function PreviewNode({
  node,
  device,
  builderFormPreview,
}: {
  node: BuilderNode;
  device: BuilderDevice;
  builderFormPreview?: { formId: string; draft: BuilderFormPreviewDraft } | null;
}) {
  const [activeTab, setActiveTab] = useState(0);
  const [hoveredTab, setHoveredTab] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [countdownNow, setCountdownNow] = useState(0);
  const [animatedWordIndex, setAnimatedWordIndex] = useState(0);
  const [flipBoxOpen, setFlipBoxOpen] = useState(false);

  useEffect(() => {
    if (node.type !== "countdown") return;
    const timer = window.setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [node.id, node.type, node.props.date]);

  useEffect(() => {
    if (node.type !== "animated-headline") return;
    const words = Array.isArray(node.props.animatedText)
      ? node.props.animatedText.filter((word): word is string => typeof word === "string" && word.length > 0)
      : [];
    if (words.length < 2) return;
    const interval = Math.max(500, Math.min(10000, Number(node.props.interval) || 2400));
    const timer = window.setInterval(
      () => setAnimatedWordIndex((index) => (index + 1) % words.length),
      interval,
    );
    return () => window.clearInterval(timer);
  }, [node.id, node.type, node.props.animatedText, node.props.interval]);

  if (
    !node.enabled ||
    node.advanced?.displayCondition === "hidden" ||
    (device === "desktop" && node.advanced?.hideOnDesktop) ||
    (device === "tablet" && node.advanced?.hideOnTablet) ||
    (device === "mobile" && node.advanced?.hideOnMobile)
  ) return null;

  const props = resolveBuilderProps(node.props, device);
  const children = node.children || [];
  const resolvedStyles = resolveBuilderStyles(node.styles, device);

  const inlineStyle = getNodeInlineStyle(node, device);
  const widgetDisplay = (fallback: "flex" | "grid") =>
    inlineStyle.display === "block" ? fallback : inlineStyle.display || fallback;

  if (hovered) {
    Object.assign(
      inlineStyle,
      builderInteractionStyleCss(
        resolveBuilderStyleInteraction(resolvedStyles, "hover"),
        device,
      ),
    );
  }

  const advancedClass = node.advanced?.cssClasses || "";

  const commonProps = {
    id: node.advanced?.cssId || undefined,
    className: advancedClass || undefined,
    style: inlineStyle,
    "data-builder-node-id": node.id,
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
  };

  if (LAYOUT_TYPES.has(node.type)) {
    return createElement(
      getLayoutHtmlTag(node),
      commonProps,
      children.map((child) => (
          <PreviewNode key={child.id} node={child} device={device} />
      )),
    );
  }

  if (node.type === "alert") {
    const colors = getBuilderAlertColors(props.alertType);
    const dismissIcon = themeIcons[String(props.dismissIcon || "X")];
    const dismissIconStyle: BuilderTextInlineStyle = {
      position: "absolute",
      top: cssLength(props.dismissIconVerticalPosition, "6px"),
      right: cssLength(props.dismissIconHorizontalPosition, "7px"),
      fontSize: cssLength(props.dismissIconSize, "16px"),
      lineHeight: 1,
      "--builder-alert-dismiss-color": String(props.dismissIconNormalColor || "inherit"),
      "--builder-alert-dismiss-hover-color": String(props.dismissIconHoverColor || props.dismissIconNormalColor || "inherit"),
      "--builder-alert-dismiss-transition": String(props.dismissIconTransitionDuration || "0.2s"),
    };
    return (
      <div
        {...commonProps}
        role="alert"
        style={{
          ...inlineStyle,
          position: "relative",
          padding: 13,
          paddingRight: props.dismissible !== false ? 42 : undefined,
          border: `1px solid ${String(props.alertBorderColor || colors.border)}`,
          borderLeftWidth: cssLength(props.alertBorderWidth, "4px"),
          borderRadius: 5,
          background: String(props.alertBackground || colors.background),
          color: colors.color,
        }}
      >
        <strong
          style={{
            color: String(props.titleColor || ""),
            fontSize: cssLength(props.titleFontSize, ""),
            fontWeight: String(props.titleFontWeight || ""),
            textShadow: String(props.titleTextShadow || ""),
          }}
        >
          {String(props.title || "This is an Alert")}
        </strong>
        <div
          style={{
            margin: "5px 0 0",
            color: String(props.descriptionColor || ""),
            fontSize: cssLength(props.descriptionFontSize, ""),
            fontWeight: String(props.descriptionFontWeight || ""),
            textShadow: String(props.descriptionTextShadow || ""),
          }}
          dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.message || "I am a description. Click the edit button to change this text.")) }}
        />
        {props.dismissible !== false ? (
          <span
            aria-hidden="true"
            style={dismissIconStyle}
            className="public-builder-alert-dismiss"
          >
            {dismissIcon ? createElement(dismissIcon, { size: cssLength(props.dismissIconSize, "16px") }) : "×"}
          </span>
        ) : null}
      </div>
    );
  }

  if (node.type === "image-gallery") {
    const images = Array.isArray(props.images) ? props.images as Array<string | { url?: string; src?: string; alt?: string; caption?: string }> : [];
    const columns = Math.max(1, Math.min(8, Number(props.columns) || 3));
    return (
      <div {...commonProps} style={{ ...inlineStyle, display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: cssLength(props.gap, "10px") }}>
        {images.length ? images.map((item, index) => {
          const entry = typeof item === "string" ? { url: item } : item;
          const src = safeMediaUrl(String(entry.url || entry.src || ""));
          return (
            <figure key={`${node.id}-gallery-${index}`} style={{ minWidth: 0, margin: 0 }}>
              <div style={{ aspectRatio: String(props.imageRatio || "auto") === "auto" ? undefined : String(props.imageRatio), overflow: "hidden", background: "#f1f5f9" }}>
                {src ? (
                  <img src={src} alt={String(entry.alt || "")} style={{ display: "block", width: "100%", height: "100%", minHeight: 65, objectFit: "cover" }} />
                ) : <div className={styles.previewPlaceholder}>Choose image</div>}
              </div>
              {props.caption && entry.caption ? <figcaption style={{ paddingTop: 5, fontSize: 11 }}>{entry.caption}</figcaption> : null}
            </figure>
          );
        }) : <div className={styles.previewPlaceholder} style={{ gridColumn: "1 / -1" }}>Add images in the Content panel</div>}
      </div>
    );
  }

  if (node.type === "menu-anchor") {
    const anchorId = String(props.anchorId || "section-anchor").replace(/[^a-zA-Z0-9_-]/g, "-");
    return <div {...commonProps} id={anchorId} style={{ ...inlineStyle, minHeight: 18, outline: "1px dashed #94a3b8", background: "#f8fafc", color: "#64748b", fontSize: 10, padding: 3 }}>⚑ Anchor: #{anchorId}</div>;
  }

  if (node.type === "read-more") {
    return <a {...commonProps} href={String(props.url || "#more")} target={props.target === "_blank" ? "_blank" : undefined} rel={props.target === "_blank" ? "noopener noreferrer" : undefined} style={{ ...inlineStyle, display: inlineStyle.display || "inline-flex", color: inlineStyle.color || "#2271b1", textDecoration: "underline", cursor: "pointer" }}>{String(props.text || "Read More")}</a>;
  }

  if (node.type === "heading") {
    const level = String(props.level || "h2");
    const headingContent = getNodeText(node);
    const heading =
      level === "h1" ? <h1 {...commonProps}>{headingContent}</h1> :
      level === "h3" ? <h3 {...commonProps}>{headingContent}</h3> :
      level === "h4" ? <h4 {...commonProps}>{headingContent}</h4> :
      level === "h5" ? <h5 {...commonProps}>{headingContent}</h5> :
      level === "h6" ? <h6 {...commonProps}>{headingContent}</h6> :
      <h2 {...commonProps}>{headingContent}</h2>;
    if (props.linkType === "dynamic") {
      return <a href={props.dynamicLink === "homepage" ? "/" : "#"}>{heading}</a>;
    }
    if (props.link) {
      return (
        <a
          href={String(props.link)}
          target={props.linkTarget === "_blank" ? "_blank" : undefined}
          rel={props.linkTarget === "_blank" ? "noopener noreferrer" : undefined}
        >
          {heading}
        </a>
      );
    }

    switch (level) {
      case "h1":
        return <h1 {...commonProps}>{getNodeText(node)}</h1>;
      case "h3":
        return <h3 {...commonProps}>{getNodeText(node)}</h3>;
      case "h4":
        return <h4 {...commonProps}>{getNodeText(node)}</h4>;
      case "h5":
        return <h5 {...commonProps}>{getNodeText(node)}</h5>;
      case "h6":
        return <h6 {...commonProps}>{getNodeText(node)}</h6>;
      default:
        return <h2 {...commonProps}>{getNodeText(node)}</h2>;
    }
  }

  if (node.type === "text") {
    const safeRichText = sanitizeHtml(String(props.content || ""), {
      allowedTags: [...sanitizeHtml.defaults.allowedTags, "h1", "h2", "h3", "h4", "h5", "h6", "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td", "hr", "span"],
      allowedAttributes: { ...sanitizeHtml.defaults.allowedAttributes, "*": ["class", "style", "title"], a: ["href", "target", "rel", "title"], img: ["src", "alt", "title", "width", "height"] },
      allowedStyles: { "*": { color: [/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,24}|transparent)$/i], "background-color": [/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,24}|transparent)$/i], "text-align": [/^(left|right|center|justify)$/i], "font-size": [/^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i], "font-weight": [/^(normal|bold|[1-9]00)$/i], "font-style": [/^(normal|italic|oblique)$/i], "text-decoration": [/^(none|underline|line-through)$/i], "line-height": [/^\d+(?:\.\d+)?(?:px|em|rem|%)?$/i] } },
      allowedSchemes: ["http", "https", "mailto", "tel"],
      allowProtocolRelative: false,
    });
    const textColumns = Number(props.textColumns);
    const textEditorStyle: BuilderTextInlineStyle = {
      ...commonProps.style,
      columnCount: Number.isInteger(textColumns) && textColumns > 0 ? textColumns : undefined,
      columnGap: cssLength(props.textColumnGap, "20px"),
      "--builder-text-paragraph-spacing": cssLength(props.paragraphSpacing, "16px"),
      "--builder-text-link-color": String(props.linkColor || "inherit"),
      "--builder-text-link-hover-color": String(props.linkHoverColor || props.linkColor || "inherit"),
      "--builder-text-link-transition-duration": cssLength(props.linkHoverTransitionDuration, "0s"),
      "--builder-drop-cap-primary-color": String(props.dropCapPrimaryColor || "#3984e8"),
      "--builder-drop-cap-secondary-color": String(props.dropCapSecondaryColor || "#ffffff"),
      "--builder-drop-cap-padding": props.dropCapView === "default"
        ? "0px"
        : cssLength(props.dropCapSize, "5px"),
      "--builder-drop-cap-space": cssLength(props.dropCapSpace, "10px"),
      "--builder-drop-cap-border-radius": cssLength(props.dropCapBorderRadius, "0%"),
      "--builder-drop-cap-border-top": cssLength(props.dropCapBorderTop, "0px"),
      "--builder-drop-cap-border-right": cssLength(props.dropCapBorderRight, "0px"),
      "--builder-drop-cap-border-bottom": cssLength(props.dropCapBorderBottom, "0px"),
      "--builder-drop-cap-border-left": cssLength(props.dropCapBorderLeft, "0px"),
      "--builder-drop-cap-text-shadow": String(props.dropCapTextShadow || "none"),
      "--builder-drop-cap-font-family": String(props.dropCapFontFamily || "inherit"),
      "--builder-drop-cap-font-size": cssLength(props.dropCapFontSize, "3.5em"),
      "--builder-drop-cap-font-weight": String(props.dropCapFontWeight || "700"),
      "--builder-drop-cap-font-style": String(props.dropCapFontStyle || "normal"),
      "--builder-drop-cap-line-height": String(props.dropCapLineHeight || "0.8"),
      "--builder-drop-cap-text-transform": String(props.dropCapTextTransform || "none"),
      "--builder-drop-cap-text-decoration": String(props.dropCapTextDecoration || "none"),
    };
    return (
      <div
        {...commonProps}
        className={`${styles.previewText} ${advancedClass} builder-text-editor${props.dropCap === true ? " builder-text-editor-drop-cap" : ""}`}
        data-builder-drop-cap-view={props.dropCap === true ? String(props.dropCapView || "default") : undefined}
        style={textEditorStyle}
        dangerouslySetInnerHTML={{ __html: safeRichText }}
      />
    );
  }

  if (node.type === "button") {
    const ButtonIcon = themeIcons[String(props.iconName || "")];
    const iconImage = safeMediaUrl(String(props.iconImage || ""));
    const iconText = String(props.icon || "");
    return (
      <a
        {...commonProps}
        href={String(props.url || "#")}
        title={String(props.tooltip || "") || undefined}
        className={`${styles.previewButton} ${advancedClass}`}
        target={props.target === "_blank" ? "_blank" : undefined}
        rel={props.target === "_blank" ? "noopener noreferrer" : undefined}
      >
        {props.iconPosition === "before" && (ButtonIcon || iconImage || iconText) ? (
          <span>
            {iconImage ? <img src={iconImage} alt="" width={16} height={16} /> : ButtonIcon ? <ButtonIcon size={16} /> : iconText}
          </span>
        ) : null}

        {getNodeText(node)}

        {props.iconPosition === "after" && (ButtonIcon || iconImage || iconText) ? (
          <span>
            {iconImage ? <img src={iconImage} alt="" width={16} height={16} /> : ButtonIcon ? <ButtonIcon size={16} /> : iconText}
          </span>
        ) : null}
      </a>
    );
  }

  if (
    node.type === "image" ||
    node.type === "featured-image" ||
    node.type === "site-logo"
  ) {
    const src =
      typeof props.src === "string"
        ? props.src
        : typeof props.image === "string"
          ? props.image
          : "";

    const imageUrl = safeMediaUrl(src);

    const image = imageUrl ? (
      <img
        src={imageUrl}
        alt={String(props.alt || "")}
        title={String(props.title || "")}
        className={styles.previewImage}
        style={{
          ...inlineStyle,
          width: inlineStyle.width || (node.type === "site-logo" ? String(props.width || "180px") : undefined),
          height: inlineStyle.height || (node.type === "site-logo" ? String(props.height || "auto") : undefined),
          objectFit: String(
            props.objectFit || "cover",
          ) as CSSProperties["objectFit"],
          objectPosition: String(props.objectPosition || "center center"),
          maxWidth: "100%",
        }}
      />
    ) : (
      <div className={styles.imagePlaceholder}>
        <ImageIcon size={24} />
        <span>Select an image</span>
      </div>
    );

    return (
      <figure
        {...commonProps}
        style={{
          margin: 0,
          textAlign: String(
            props.alignment || "left",
          ) as CSSProperties["textAlign"],
        }}
      >
        {props.link ? (
          <a
            href={String(props.link)}
            target={props.linkTarget === "_blank" ? "_blank" : undefined}
            rel="noreferrer"
          >
            {image}
          </a>
        ) : (
          image
        )}

        {props.caption ? (
          <figcaption>{String(props.caption)}</figcaption>
        ) : null}
      </figure>
    );
  }

  if (node.type === "divider") {
    return (
      <BuilderDivider
        {...commonProps}
        width={cssLength(props.width, "100%")}
        align={String(props.align || "center")}
        lineStyle={String(props.style || "solid")}
        weight={cssLength(props.weight || props.thickness, "1px")}
        color={String(props.color || "#e2e8f0")}
        gap={cssLength(props.gap, "15px")}
        look={String(props.look || "line")}
        text={String(props.text || "Divider")}
        htmlTag={String(props.htmlTag || "span")}
        textAlign={String(props.textAlign || "center")}
        iconName={String(props.iconName || "Star")}
        textSpacing={cssLength(props.textSpacing, "12px")}
        textFontFamily={String(props.textFontFamily || "")}
        textFontSize={cssLength(props.textFontSize, "")}
        textFontWeight={String(props.textFontWeight || "")}
        textFontStyle={String(props.textFontStyle || "normal")}
        textLineHeight={cssLength(props.textLineHeight, "")}
        textLetterSpacing={cssLength(props.textLetterSpacing, "")}
        textTransform={String(props.textTransform || "none")}
        textDecoration={String(props.textDecoration || "none")}
        textStrokeWidth={cssLength(props.textStrokeWidth, "0px")}
        textStrokeColor={String(props.textStrokeColor || "#334155")}
        textShadow={String(props.textShadow || "")}
        iconView={String(props.iconView || "default")}
        iconSize={cssLength(props.iconSize, "16px")}
        iconPadding={cssLength(props.iconPadding, "0px")}
        iconPrimaryColor={String(props.iconPrimaryColor || "#334155")}
        iconSecondaryColor={String(props.iconSecondaryColor || "#ffffff")}
        iconAlign={String(props.iconAlign || "center")}
        iconSpacing={cssLength(props.iconSpacing, "12px")}
        iconRotate={String(props.iconRotate || "0deg")}
        iconBorderWidth={cssLength(props.iconBorderWidth, "0px")}
        iconBorderRadius={cssLength(props.iconBorderRadius, "0px")}
      />
    );
  }

  if (node.type === "spacer") {
    return (
      <div
        {...commonProps}
        className={styles.previewSpacer}
        style={{
          ...inlineStyle,
          minHeight: String(props.height || "40px"),
        }}
      />
    );
  }

  if (node.type === "icon") {
    const iconName = typeof props.iconName === "string" ? props.iconName : "";
    const Icon = iconName ? themeIcons[iconName] : null;
    const iconImage = typeof props.iconImage === "string" && props.iconImage
      ? props.iconImage
      : typeof props.src === "string" ? props.src : "";
    const symbol = typeof props.symbol === "string" ? props.symbol : "";
    const sizeCss = cssLength(props.size, "24px");
    const color = String(inlineStyle.color || props.iconColor || props.color || "#0c2f55");
    const iconView = ["stacked", "framed"].includes(String(props.iconView)) ? String(props.iconView) : "default";
    const iconShape = String(props.iconShape || "circle");
    const iconPadding = cssLength(props.iconPadding, "10px");
    const iconContainerSize = `calc(${sizeCss} + ${iconPadding} + ${iconPadding})`;
    const iconFrameWidth = cssLength(props.iconFrameWidth, "1px");
    const iconFrameColor = String(props.iconFrameColor || "#0c2f55");
    const iconContainerStyle: CSSProperties = {
      ...inlineStyle,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      boxSizing: "border-box",
      width: inlineStyle.width || (iconView === "default" ? undefined : iconContainerSize),
      height: inlineStyle.height || (iconView === "default" ? undefined : iconContainerSize),
      padding: iconView === "default" ? inlineStyle.padding : 0,
      borderRadius: iconView === "default" ? inlineStyle.borderRadius : iconShape === "circle" ? "50%" : "0px",
      background: iconView === "stacked" ? String(props.iconBackground || "#0c2f55") : inlineStyle.background,
      border: iconView === "framed" ? `${iconFrameWidth} solid ${iconFrameColor}` : inlineStyle.border,
      fontSize: inlineStyle.fontSize || sizeCss,
      color,
    };
    const iconContent: ReactNode = iconImage ? (
      <span {...commonProps} className={styles.previewIcon} style={iconContainerStyle}>
        <img src={safeMediaUrl(iconImage)} alt={String(props.alt || "")} style={{ width: sizeCss, height: sizeCss, objectFit: "contain" }} />
      </span>
    ) : !Icon && !symbol ? null : (
      <span {...commonProps} className={styles.previewIcon} style={iconContainerStyle}>
        {Icon ? <Icon size={24} style={{ width: sizeCss, height: sizeCss, color }} /> : symbol}
      </span>
    );
    if (!iconContent) return null;
    const href = safeMediaUrl(String(props.link || props.url || ""));
    const target = props.linkTarget === "_blank" ? "_blank" : "_self";
    return href ? <a href={href} target={target} rel={target === "_blank" ? "noopener noreferrer" : undefined} aria-label={String(props.alt || iconName || "Icon link")} onClick={(event) => event.preventDefault()} style={{ display: "inline-flex", color: "inherit", textDecoration: "none" }}>{iconContent}</a> : iconContent;
  }

  if (node.type === "icon-list") {
    const items = Array.isArray(props.items)
      ? props.items as Array<Record<string, unknown>>
      : [];
    const listLayout = String(props.layout || "list");
    const listColumns = Math.max(1, Math.min(6, Number(props.columns) || 2));
    const iconSizeCss = cssLength(props.iconSize, "16px");
    const itemGap = cssLength(props.iconGap, "9px");
    const itemSpacing = cssLength(props.itemSpacing ?? props.gap, "12px");
    const display = listLayout === "grid" ? "grid" : "flex";
    const listAlignment = String(props.listAlignment || "left");
    const listAlignValue = listAlignment === "center" ? "center" : listAlignment === "right" ? "flex-end" : "flex-start";

    return (
      <ul
        {...commonProps}
        style={{
          ...inlineStyle,
          listStyle: "none",
          padding: 0,
          margin: 0,
          display,
          flexDirection: listLayout === "inline" ? "row" : "column",
          flexWrap: inlineStyle.flexWrap || (listLayout === "inline" ? "wrap" : "nowrap"),
          gridTemplateColumns: inlineStyle.gridTemplateColumns || (listLayout === "grid" ? `repeat(${listColumns}, minmax(0, 1fr))` : undefined),
          alignItems: listLayout === "inline" ? "center" : listAlignValue,
          justifyContent: listLayout === "inline" ? listAlignValue : "flex-start",
          justifyItems: listLayout === "grid" ? (listAlignment === "center" ? "center" : listAlignment === "right" ? "end" : "start") : undefined,
          gap: itemSpacing,
          rowGap: itemSpacing,
          columnGap: itemSpacing,
        }}
      >
        {items.map((item, index) => {
          const iconName = typeof item.iconName === "string" ? item.iconName : "Check";
          const ItemIcon = iconName ? themeIcons[iconName] : null;
          const iconImage = safeMediaUrl(String(item.iconImage || ""));
          const hasItemIcon = Boolean(iconImage || ItemIcon);
          const content = (
            <>
              {hasItemIcon ? (
                <span style={{ display: "inline-flex", alignItems: "center", flex: "0 0 auto", color: String(props.iconColor || "#3984e8") }}>
                  {iconImage ? (
                    <img src={iconImage} alt="" style={{ width: iconSizeCss, height: iconSizeCss, objectFit: "contain" }} />
                  ) : ItemIcon ? (
                    <ItemIcon size={16} style={{ width: iconSizeCss, height: iconSizeCss, color: String(props.iconColor || "#3984e8") }} />
                  ) : null}
                </span>
              ) : null}
              <span>{String(item.text || item.label || `List item ${index + 1}`)}</span>
            </>
          );
          const href = String(item.url || "").trim();
          const contentStyle: CSSProperties = {
            display: "inline-flex",
            alignItems: "center",
            gap: itemGap,
            color: "inherit",
            textDecoration: "none",
          };

          return (
            <li
              key={String(item.id || index)}
              style={{
                display: "flex",
                alignItems: "center",
                minWidth: 0,
                gap: itemGap,
                borderBottom: props.divider ? `1px solid ${String(props.dividerColor || "#e2e8f0")}` : undefined,
              }}
            >
              {href ? <a href={href} style={contentStyle}>{content}</a> : <span style={contentStyle}>{content}</span>}
            </li>
          );
        })}
      </ul>
    );
  }

  if (node.type === "social-icons") {
    const icons = Array.isArray(props.icons) ? props.icons as Array<Record<string, unknown>> : [];
    const iconSizeCss = cssLength(props.iconSize, "22px");
    const buttonSizeCss = cssLength(props.buttonSize, "40px");
    const shape = String(props.shape || "circle");
    const layoutMode = String(props.layoutMode || "inline");
    const alignment = String(props.horizontalAlignment || props.alignment || "inherit");
    const iconGap = cssLength(props.iconGap ?? props.gap ?? inlineStyle.gap, "12px");
    const radius = cssLength(props.shapeRadius, shape === "square" ? "4px" : shape === "rounded" ? "10px" : "999px");
    const socialWidthMode = getWidthMode(node.advanced?.widthMode, device);
    const inheritedWidth = alignment === "inherit" && socialWidthMode === "default" ? "fit-content" : inlineStyle.width;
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
    return (
      <div {...commonProps} style={{ ...inlineStyle, display: "flex", flexDirection: layoutMode === "block" ? "column" : "row", alignItems: alignment === "inherit" ? (layoutMode === "block" ? (inlineStyle.alignItems || "flex-start") : (inlineStyle.alignItems || "center")) : layoutMode === "block" ? (alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start") : (inlineStyle.alignItems || "center"), justifyContent: layoutMode === "block" ? "flex-start" : alignment === "inherit" ? (inlineStyle.justifyContent || "flex-start") : alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start", width: alignment === "inherit" ? inheritedWidth : inlineStyle.width || "100%", flexWrap: layoutMode === "block" ? "nowrap" : "wrap", gap: iconGap, rowGap: iconGap, columnGap: iconGap }}>
        {icons.map((entry, index) => {
          const name = String(entry.iconName || entry.name || "");
          const SocialIcon = name ? themeIcons[name] : null;
          const image = safeMediaUrl(String(entry.iconImage || ""));
          if (!SocialIcon && !image) return null;
          const label = String(entry.label || entry.name || name || "Social link");
          const href = safeMediaUrl(String(entry.url || "")) || "#";
          const useBrandColors = props.useBrandColors !== false && (!props.iconColor || String(props.iconColor).toLowerCase() === "#ffffff" || props.useBrandColors === true);
          const iconColor = useBrandColors ? getBrandColor(name || label) : String(props.iconColor || "#0c2f55");
          const hoverIconColor = String(props.hoverIconColor || iconColor);
          const backgroundColor = String(props.iconBackground || props.backgroundColor || "transparent");
          const hoverBackgroundColor = String(props.hoverBackgroundColor || "transparent");
          const target = String(entry.target || props.target || "_blank") === "_self" ? "_self" : "_blank";
          return (
            <a key={String(entry.id || index)} href={href} aria-label={label} title={label} target={target} rel={target === "_blank" ? "noopener noreferrer" : undefined}
              onClick={(event) => event.preventDefault()}
              onMouseEnter={(event) => { event.currentTarget.style.color = hoverIconColor; event.currentTarget.style.backgroundColor = hoverBackgroundColor; const svg = event.currentTarget.querySelector("svg"); if (svg) svg.style.fill = hoverIconColor; }}
              onMouseLeave={(event) => { event.currentTarget.style.color = iconColor; event.currentTarget.style.backgroundColor = backgroundColor; const svg = event.currentTarget.querySelector("svg"); if (svg) svg.style.fill = ""; }}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto", width: buttonSizeCss, height: buttonSizeCss, borderRadius: radius, color: iconColor, background: backgroundColor, textDecoration: "none", transition: "color .18s ease, background-color .18s ease" }}>
              {image ? <img src={image} alt="" style={{ width: iconSizeCss, height: iconSizeCss, objectFit: "contain" }} /> : SocialIcon ? <SocialIcon size={22} color={useBrandColors ? "currentColor" : iconColor} style={{ width: iconSizeCss, height: iconSizeCss, color: "currentColor" }} /> : null}
            </a>
          );
        })}
      </div>
    );
  }

  if (node.type === "video") {
    return (
      <BuilderVideoPlayer
        id={node.advanced?.cssId || undefined}
        className={advancedClass || undefined}
        nodeId={node.id}
        preview
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        source={String(props.source || "auto")}
        url={String(props.url || "")}
        poster={String(props.poster || "")}
        startTime={props.startTime as number | string | undefined}
        endTime={props.endTime as number | string | undefined}
        autoplay={Boolean(props.autoplay)}
        playOnMobile={Boolean(props.playOnMobile)}
        muted={Boolean(props.muted)}
        loop={Boolean(props.loop)}
        controls={props.controls !== false}
        captions={Boolean(props.captions)}
        captionsUrl={String(props.captionsUrl || "")}
        captionsLanguage={String(props.captionsLanguage || "en")}
        captionsLabel={String(props.captionsLabel || "Captions")}
        privacyMode={Boolean(props.privacyMode)}
        lazyLoad={props.lazyLoad !== false}
        suggestedVideos={String(props.suggestedVideos || "any")}
        modestBranding={Boolean(props.modestBranding)}
        showTitle={props.showTitle !== false}
        showPortrait={props.showPortrait !== false}
        showByline={props.showByline !== false}
        showInfo={props.showInfo !== false}
        showLogo={props.showLogo !== false}
        controlsColor={String(props.controlsColor || "")}
        downloadButton={props.downloadButton !== false}
        preload={String(props.preload || "metadata")}
        imageOverlay={Boolean(props.imageOverlay)}
        playIcon={props.playIcon !== false}
        lightbox={Boolean(props.lightbox)}
        aspectRatio={String(props.aspectRatio || "16:9")}
        objectFit={String(props.objectFit || "cover")}
        overlayOpacity={props.overlayOpacity as number | string | undefined}
        overlayColor={String(props.overlayColor || "#000000")}
        playIconColor={String(props.playIconColor || "#ffffff")}
        playIconSize={props.playIconSize as number | string | undefined}
        buttonStyle={String(props.buttonStyle || "icon")}
        playIconName={String(props.playIconName || "Play")}
        playButtonText={String(props.playButtonText || "Play Video")}
        activeGlow={props.activeGlow !== false}
        glowAnimationType={String(props.glowAnimationType || "ripple")}
        style={inlineStyle}
      />
    );
  }

  if (node.type === "audio") {
    return (
      <audio
        {...commonProps}
        src={String(props.url || "")}
        controls={props.controls !== false}
        autoPlay={Boolean(props.autoplay)}
        loop={Boolean(props.loop)}
        preload={( ["auto", "metadata", "none"].includes(String(props.preload)) ? props.preload : "metadata") as "auto" | "metadata" | "none"}
        style={{ ...inlineStyle, width: inlineStyle.width || "100%" }}
      />
    );
  }

  if (node.type === "icon-box") {
    const position = String(props.iconPosition || "top");
    const iconName = typeof props.iconName === "string" ? props.iconName : "";
    const Icon = iconName ? themeIcons[iconName] : null;
    const iconImage = safeMediaUrl(String(props.iconImage || ""));
    const iconSizeCss = cssLength(props.iconSize, "40px");
    const symbol = typeof props.symbol === "string" ? props.symbol : "";
    const hasIcon = Boolean(iconImage || Icon || symbol);
    const titleStyle = resolvedStyles.iconBoxTitle || {};
    const descriptionStyle = resolvedStyles.iconBoxDescription || {};
    const textStyle = (value: typeof titleStyle): CSSProperties => builderInteractionStyleCss({
      color: hovered ? value.hoverColor || value.color : value.color,
      typography: hovered ? { ...value.typography, ...value.hoverTypography } : value.typography,
    }, device);
    const titleTagValue = String(props.titleTag || "h3");
    const TitleTag = (["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].includes(titleTagValue)
      ? titleTagValue
      : "h3") as "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "p";
    const title = <TitleTag data-builder-icon-box-title="true" style={textStyle(titleStyle)}>{String(props.title || "Title")}</TitleTag>;
    const linkedTitle = props.linkType !== "dynamic" && props.link
      ? <a href={String(props.link)} target={props.linkTarget === "_blank" ? "_blank" : undefined} rel={props.linkTarget === "_blank" ? "noopener noreferrer" : undefined} style={{ color: "inherit", textDecoration: "none" }}>{title}</a>
      : title;

    return (
      <div
        {...commonProps}
        style={{
          ...inlineStyle,
          display: widgetDisplay("flex"),
          flexDirection: inlineStyle.flexDirection || (position === "left" ? "row" : position === "right" ? "row-reverse" : position === "bottom" ? "column-reverse" : "column"),
          alignItems: inlineStyle.alignItems || "center",
          justifyContent: inlineStyle.justifyContent || "flex-start",
          flexWrap: inlineStyle.flexWrap || "nowrap",
          gap: inlineStyle.gap || cssLength(props.gap, "12px"),
        }}
      >
        {hasIcon ? (
          <div style={{ fontSize: iconSizeCss, color: String(inlineStyle.color || props.iconColor || "#3984e8"), flex: "0 0 auto" }}>
            {iconImage ? (
              <img src={iconImage} alt="" style={{ width: iconSizeCss, height: iconSizeCss, objectFit: "contain" }} />
            ) : Icon ? (
              <Icon size={40} style={{ width: iconSizeCss, height: iconSizeCss, color: "currentColor" }} />
            ) : symbol}
          </div>
        ) : null}
        <div style={{ textAlign: String(props.contentAlignment || "center") as CSSProperties["textAlign"] }}>
          {linkedTitle}
          <div data-builder-icon-box-description="true" style={textStyle(descriptionStyle)} dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.description || "")) }} />
        </div>
      </div>
    );
  }

  if (node.type === "image-box") {
    const position = String(props.imagePosition || "top");
    const imageAlignment = String(props.imageAlignment || "center");
    const contentAlignment = String(props.contentAlignment || "center");
    const imageSrc = safeMediaUrl(String(props.image || props.src || ""));
    const imageBoxImageStyle = resolvedStyles.imageBoxImage || {};
    const imageBoxImageBorder = hovered
      ? { ...(imageBoxImageStyle.border || {}), ...(imageBoxImageStyle.hoverBorder || {}) }
      : imageBoxImageStyle.border || {};
    const image = imageSrc ? (
      <img
        data-builder-image-box-image="true"
        src={imageSrc}
        alt={String(props.alt || "")}
        title={String(props.title || "")}
        style={{
          maxWidth: "100%",
          objectFit: String(props.objectFit || "cover") as CSSProperties["objectFit"],
          ...builderBorderToCss(imageBoxImageBorder, device),
        }}
      />
    ) : (
      <div className={styles.imagePlaceholder}>
        <ImageIcon size={22} />
      </div>
    );
    const imageBoxTitleStyle = resolvedStyles.imageBoxTitle || {};
    const imageBoxDescriptionStyle = resolvedStyles.imageBoxDescription || {};
    const imageBoxTextStyle = (
      textStyle: typeof imageBoxTitleStyle,
    ): CSSProperties =>
      builderInteractionStyleCss(
        {
          color: hovered
            ? textStyle.hoverColor || textStyle.color
            : textStyle.color,
          typography: hovered
            ? { ...textStyle.typography, ...textStyle.hoverTypography }
            : textStyle.typography,
        },
        device,
      );
    const imageAlignmentFlex =
      imageAlignment === "left" || imageAlignment === "top"
        ? "flex-start"
        : imageAlignment === "right" || imageAlignment === "bottom"
          ? "flex-end"
          : "center";
    return (
      <div
        {...commonProps}
        style={{
          ...inlineStyle,
          display: widgetDisplay("flex"),
          flexDirection: inlineStyle.flexDirection || (position === "left" ? "row" : position === "right" ? "row-reverse" : position === "bottom" ? "column-reverse" : "column"),
          alignItems: inlineStyle.alignItems || "center",
          justifyContent: inlineStyle.justifyContent || "flex-start",
          flexWrap: inlineStyle.flexWrap || "nowrap",
          gap: inlineStyle.gap || 12,
        }}
      >
        <div
          style={{
            width: position === "top" || position === "bottom" ? "100%" : undefined,
            textAlign: imageAlignment as CSSProperties["textAlign"],
            alignSelf: position === "top" || position === "bottom" ? "stretch" : imageAlignmentFlex,
          }}
        >
          {props.linkType !== "dynamic" && props.link ? (
            <a
              href={String(props.link)}
              target={props.linkTarget === "_blank" ? "_blank" : undefined}
              rel={props.linkTarget === "_blank" ? "noopener noreferrer" : undefined}
            >
              {image}
            </a>
          ) : image}
        </div>
        <div
          style={{
            width: position === "top" || position === "bottom" ? "100%" : undefined,
            flex: position === "left" || position === "right" ? "1 1 0%" : undefined,
            minWidth: 0,
            textAlign: contentAlignment as CSSProperties["textAlign"],
          }}
        >
          {(() => {
            const tagValue = String(props.titleTag || "h3");
            const TitleTag = (["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].includes(tagValue)
              ? tagValue
              : "h3") as "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "p";
            const title = <TitleTag data-builder-image-box-title="true" style={imageBoxTextStyle(imageBoxTitleStyle)}>{String(props.title || "Image Box")}</TitleTag>;
            return props.linkType !== "dynamic" && props.link
              ? <a href={String(props.link)} target={props.linkTarget === "_blank" ? "_blank" : undefined} rel={props.linkTarget === "_blank" ? "noopener noreferrer" : undefined} style={{ color: "inherit", textDecoration: "none" }}>{title}</a>
              : title;
          })()}
          <div
            data-builder-image-box-description="true"
            style={imageBoxTextStyle(imageBoxDescriptionStyle)}
            dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.description || "")) }}
          />
          {props.caption ? <small>{String(props.caption)}</small> : null}
        </div>
      </div>
    );
  }

  if (node.type === "site-title") {
    const title = <strong {...commonProps}>{getNodeText(node)}</strong>;
    return props.link ? (
      <a href={String(props.link)} style={{ color: "inherit" }}>
        {title}
      </a>
    ) : (
      title
    );
  }

  if (node.type === "search-form") {
    return (
      <form
        {...commonProps}
        action="/search"
        style={{
          ...inlineStyle,
          display: widgetDisplay("flex"),
          flexDirection: inlineStyle.flexDirection || "row",
          alignItems: inlineStyle.alignItems || "center",
          justifyContent: inlineStyle.justifyContent || "flex-start",
          flexWrap: inlineStyle.flexWrap || "nowrap",
          width: inlineStyle.width || "100%",
          maxWidth: inlineStyle.maxWidth || "100%",
          minWidth: 0,
          gap: inlineStyle.gap || 8,
          boxSizing: "border-box",
        }}
      >
        <input
          name="q"
          placeholder={String(props.placeholder || "Search...")}
          style={{ ...CONTROL_STYLE, flex: "1 1 0%", minWidth: 0 }}
        />
        {props.showButton !== false ? (
          <button type="submit" style={{ ...BUTTON_STYLE, flex: "0 0 auto" }}>
            {String(props.buttonText || "Search")}
          </button>
        ) : null}
      </form>
    );
  }

  if (node.type === "menu") {
    const menuBreakpoint = Math.max(320, Math.min(1920, Number(props.mobileBreakpoint || 1024)));
    const showMobileMenu = device === "mobile" || (device === "tablet" && menuBreakpoint >= 768);
    if (showMobileMenu && props.mobileToggle !== false) {
      const openIconName = Object.prototype.hasOwnProperty.call(props, "openIcon")
        ? String(props.openIcon || "")
        : "Menu";
      const closeIconName = Object.prototype.hasOwnProperty.call(props, "closeIcon")
        ? String(props.closeIcon || "")
        : "X";
      const OpenIcon = openIconName ? themeIcons[openIconName] : null;
      const CloseIcon = closeIconName ? themeIcons[closeIconName] : null;
      const mobileMenuAlignment = props.alignment === "center"
        ? "center"
        : props.alignment === "right"
          ? "flex-end"
          : props.alignment === "justify"
            ? "space-between"
            : "flex-start";
      const mobilePanelGradient = props.mobilePanelBackgroundType === "gradient" || (!props.mobilePanelBackgroundType && Boolean(props.mobilePanelGradient));
      const mobileMenuStyleMap = props.menuItemStyles && typeof props.menuItemStyles === "object"
        ? props.menuItemStyles as Record<string, Record<string, Record<string, unknown>>>
        : {};
      const mobileSubmenuStyleMap = props.submenuItemStyles && typeof props.submenuItemStyles === "object"
        ? props.submenuItemStyles as Record<string, Record<string, Record<string, unknown>>>
        : {};
      const mobileMenuStyleFor = (state: "normal" | "hover" | "active", depth = 0) => {
        const styleMap = depth > 0 ? mobileSubmenuStyleMap : mobileMenuStyleMap;
        return {
          ...(styleMap.desktop?.[state] || {}),
          ...(styleMap[device]?.[state] || {}),
        };
      };
      const mobilePreviewItems = (entries: unknown[], depth = 0): ReactNode => entries.map((entry, index) => {
          if (!entry || typeof entry !== "object") return null;
          const menuItem = entry as Record<string, unknown>;
          const itemId = String(menuItem.id || `${depth}-${index}-${menuItem.label || menuItem.title || "item"}`);
          const iconName = String(menuItem.iconName || props.itemIconName || "");
          const ItemIcon = iconName ? themeIcons[iconName] : null;
          const ItemImage = safeMediaUrl(String(menuItem.iconImage || ""));
          const label = String(menuItem.label || menuItem.title || "Menu item");
          const nestedItems = Array.isArray(menuItem.children) ? menuItem.children : [];
          const isPreviewActive = depth === 0 && index === 0;
          const normalStyle = {
            ...mobileMenuStyleFor("normal", depth),
            ...(isPreviewActive ? mobileMenuStyleFor("active", depth) : {}),
          };
          const hoverStyle = mobileMenuStyleFor("hover", depth);
          const normalGradient = normalStyle.backgroundGradient && typeof normalStyle.backgroundGradient === "object"
            ? normalStyle.backgroundGradient as Record<string, unknown>
            : null;
          const itemBackground = normalGradient
            ? `linear-gradient(${Number(normalGradient.angle ?? 135)}deg, ${String(normalGradient.color1 || "#ffffff")}, ${String(normalGradient.color2 || "#eaf1fb")})`
            : String(normalStyle.backgroundColor || "transparent");
          return (
            <div key={itemId}>
              <div
                onMouseEnter={(event) => {
                  event.currentTarget.style.color = String(hoverStyle.color || normalStyle.color || props.mobilePanelColor || "#1f2937");
                  if (hoverStyle.backgroundGradient && typeof hoverStyle.backgroundGradient === "object") {
                    const gradient = hoverStyle.backgroundGradient as Record<string, unknown>;
                    event.currentTarget.style.background = `linear-gradient(${Number(gradient.angle ?? 135)}deg, ${String(gradient.color1 || "#ffffff")}, ${String(gradient.color2 || "#eaf1fb")})`;
                  } else {
                    event.currentTarget.style.background = String(hoverStyle.backgroundColor || itemBackground);
                  }
                  const icon = event.currentTarget.querySelector<HTMLElement>("[data-preview-menu-icon]");
                  if (icon) icon.style.color = String(hoverStyle.iconColor || hoverStyle.color || normalStyle.iconColor || props.mobilePanelIconColor || "#1f2937");
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.color = String(normalStyle.color || props.mobilePanelColor || "#1f2937");
                  event.currentTarget.style.background = itemBackground;
                  const icon = event.currentTarget.querySelector<HTMLElement>("[data-preview-menu-icon]");
                  if (icon) icon.style.color = String(normalStyle.iconColor || props.mobilePanelIconColor || props.mobilePanelColor || "#1f2937");
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  padding: "10px 8px",
                  paddingLeft: 8 + depth * 14,
                  borderRadius: 5,
                  color: String(normalStyle.color || props.mobilePanelColor || "#1f2937"),
                  background: itemBackground,
                  cursor: "default",
                  transition: "color 140ms ease, background 140ms ease",
                }}
              >
                {ItemImage ? <img data-preview-menu-icon="true" src={ItemImage} alt="" style={{ width: 16, height: 16, objectFit: "contain", flex: "0 0 auto" }} /> : ItemIcon ? <ItemIcon data-preview-menu-icon="true" size={16} style={{ color: String(normalStyle.iconColor || props.mobilePanelIconColor || props.mobilePanelColor || "#1f2937"), flex: "0 0 auto" }} /> : null}
                <span>{label}</span>
                {nestedItems.length ? <ChevronDown size={14} style={{ marginLeft: "auto" }} /> : null}
              </div>
              {nestedItems.length ? <div>{mobilePreviewItems(nestedItems, depth + 1)}</div> : null}
            </div>
          );
        });
      return (
        <nav
          {...commonProps}
          aria-label="Mobile navigation preview"
          style={{ ...inlineStyle, display: "flex", alignItems: "center", justifyContent: mobileMenuAlignment, width: inlineStyle.width || "100%", position: "relative", boxSizing: "border-box" }}
        >
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={(event) => {
              event.stopPropagation();
              setMobileMenuOpen((open) => !open);
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.color = String(props.toggleHoverIconColor || props.iconColor || "#3984e8");
              event.currentTarget.style.backgroundColor = String(props.toggleHoverBackgroundColor || "transparent");
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.color = String(props.iconColor || "#0c2f55");
              event.currentTarget.style.backgroundColor = String(props.toggleBackgroundColor || "transparent");
            }}
            style={{
              ...BUTTON_STYLE,
              border: 0,
              padding: 6,
              background: String(props.toggleBackgroundColor || "transparent"),
              color: String(props.iconColor || "#0c2f55"),
            }}
          >
            {mobileMenuOpen
              ? CloseIcon ? <CloseIcon size={22} /> : null
              : OpenIcon ? <OpenIcon size={22} /> : null}
          </button>
          {mobileMenuOpen ? (
            <div
              role="presentation"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                position: "absolute",
                zIndex: 80,
                top: 0,
                left: 0,
                right: 0,
                minHeight: "min(560px, 75vh)",
                display: "flex",
                justifyContent: props.mobilePosition === "left" ? "flex-start" : "flex-end",
                alignItems: "stretch",
                background: String(props.mobileOverlayColor || "rgba(15,23,42,.48)"),
                boxShadow: "0 8px 24px rgba(15,23,42,.12)",
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation preview"
                onClick={(event) => event.stopPropagation()}
                style={{
                  width: props.mobileLayout === "fullscreen" ? "100%" : String(props.mobileWidth || "280px"),
                  maxWidth: "100%",
                  minWidth: 0,
                  minHeight: props.mobileLayout === "dropdown" ? "auto" : "min(560px, 75vh)",
                  maxHeight: props.mobileLayout === "dropdown" ? "min(560px, 75vh)" : "min(560px, 75vh)",
                  overflowY: "auto",
                  boxSizing: "border-box",
                  padding: 16,
                  backgroundColor: String(props.mobilePanelBackground || "#ffffff"),
                  backgroundImage: mobilePanelGradient && props.mobilePanelGradient && typeof props.mobilePanelGradient === "object"
                    ? `linear-gradient(${Number((props.mobilePanelGradient as Record<string, unknown>).angle ?? 135)}deg, ${String((props.mobilePanelGradient as Record<string, unknown>).color1 || "#ffffff")}, ${String((props.mobilePanelGradient as Record<string, unknown>).color2 || "#eaf1fb")})`
                    : undefined,
                  alignSelf: props.mobileLayout === "dropdown" ? "flex-start" : "stretch",
                  color: String(props.mobilePanelColor || "#1f2937"),
                  boxShadow: "0 8px 24px rgba(15,23,42,.18)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, paddingBottom: 12, borderBottom: "1px solid rgba(148,163,184,.25)" }}>
                  {props.mobileLogo ? <a href={String(props.mobileLogoLinkType === "homepage" ? "/" : props.mobileLogoLinkType === "current-page" ? "#" : props.mobileLogoLink || "/")} onClick={(event) => event.preventDefault()} style={{ display: "block", minWidth: 0, maxWidth: "calc(100% - 48px)" }}><img src={safeMediaUrl(String(props.mobileLogo))} alt={String(props.mobileLogoAlt || "Mobile menu logo")} style={{ display: "block", maxWidth: 180, maxHeight: 54, objectFit: "contain" }} /></a> : <strong>Menu</strong>}
                  <button
                    type="button"
                    aria-label="Close mobile menu preview"
                    onClick={() => setMobileMenuOpen(false)}
                    onMouseEnter={(event) => { event.currentTarget.style.color = String(props.closeIconHoverColor || "#3984e8"); }}
                    onMouseLeave={(event) => { event.currentTarget.style.color = String(props.closeIconColor || props.iconColor || "#0c2f55"); }}
                    style={{ ...BUTTON_STYLE, flex: "0 0 auto", color: String(props.closeIconColor || props.iconColor || "#0c2f55"), background: "transparent", border: 0 }}
                  >
                    {CloseIcon ? <CloseIcon size={20} /> : null}
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, paddingTop: 12 }}>
                  {mobilePreviewItems(Array.isArray(props.items) ? props.items : [])}
                </div>
              </div>
            </div>
          ) : null}
        </nav>
      );
    }

    const menuDirection = props.orientation === "vertical" ? "column" : "row";
    const menuAlignment =
      props.alignment === "center"
        ? "center"
        : props.alignment === "right"
          ? "flex-end"
          : props.alignment === "justify"
            ? "space-between"
            : "flex-start";
    const menuItems = Array.isArray(props.items)
      ? (props.items as Array<{
          id?: string;
          label?: string;
          title?: string;
          url?: string;
          href?: string;
          target?: string;
          children?: Array<Record<string, unknown>>;
          iconName?: string;
        }>)
      : [];
    const renderMenuItem = (
      item: (typeof menuItems)[number],
      index: number,
    ): ReactNode => {
      const ItemIcon = themeIcons[String(props.itemIconName || item.iconName || "")];
      return (
        <li key={item.id || index}>
          <a
            href={item.url || item.href || "#"}
            target={item.target === "_blank" ? "_blank" : undefined}
            rel={item.target === "_blank" ? "noopener noreferrer" : undefined}
            style={{ color: "var(--builder-menu-text-color, inherit)", backgroundColor: "var(--builder-menu-background-color, transparent)" }}
          >
            {ItemIcon ? (
              <ItemIcon
                size={16}
                className={styles.menuItemIcon}
                style={{ color: "var(--builder-menu-item-icon-color, currentColor)" }}
              />
            ) : null}
            {item.label || item.title || "Menu item"}
          </a>
          {item.children?.length ? (
            <ul>{item.children.map((child, childIndex) => renderMenuItem(
              child as (typeof menuItems)[number],
              childIndex,
            ))}</ul>
          ) : null}
        </li>
      );
    };

    const menuItemStyles = props.menuItemStyles && typeof props.menuItemStyles === "object"
      ? props.menuItemStyles as Record<string, Record<string, Record<string, unknown>>>
      : {};
    const submenuItemStyles = props.submenuItemStyles && typeof props.submenuItemStyles === "object"
      ? props.submenuItemStyles as Record<string, Record<string, Record<string, unknown>>>
      : {};
    const desktopMenuStyles = menuItemStyles.desktop || {};
    const selectedMenuStyles = menuItemStyles[device] || {};
    const currentMenuStyles = Object.fromEntries(
      (["normal", "hover", "active"] as const).map((state) => [
        state,
        {
          ...(desktopMenuStyles[state] || {}),
          ...(selectedMenuStyles[state] || {}),
        },
      ]),
    ) as Record<string, Record<string, unknown>>;
    const desktopSubmenuStyles = submenuItemStyles.desktop || {};
    const selectedSubmenuStyles = submenuItemStyles[device] || {};
    const currentSubmenuStyles = Object.fromEntries(
      (["normal", "hover", "active"] as const).map((state) => [
        state,
        {
          ...(desktopSubmenuStyles[state] || {}),
          ...(selectedSubmenuStyles[state] || {}),
        },
      ]),
    ) as Record<string, Record<string, unknown>>;
    const cssColor = (value: unknown) => typeof value === "string" && /^(#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\)|[a-z]{3,24}|transparent|var\(--builder-color-[a-zA-Z0-9_-]+\))$/i.test(value) ? value : "";
    const menuSelectorId = node.id.replace(/[^a-zA-Z0-9_-]/g, "_");
    const menuSelector = `[data-builder-node-id="${menuSelectorId}"]`;
    const stateDeclarations = (state: Record<string, unknown> | undefined) => {
      if (!state) return "";
      const declarations = [
        cssColor(state.iconColor) ? `--builder-menu-item-icon-color:${cssColor(state.iconColor)}` : "",
        cssColor(state.color) ? `--builder-menu-text-color:${cssColor(state.color)}` : "",
        cssColor(state.backgroundColor) ? `--builder-menu-background-color:${cssColor(state.backgroundColor)}` : "",
        Object.prototype.hasOwnProperty.call(state, "backgroundGradient")
          ? (() => {
              const gradient = state.backgroundGradient && typeof state.backgroundGradient === "object"
                ? state.backgroundGradient as Record<string, unknown>
                : null;
              return gradient
                ? `background-image:linear-gradient(${Math.max(0, Math.min(360, Number(gradient.angle ?? 135)))}deg, ${cssColor(gradient.color1) || "#ffffff"}, ${cssColor(gradient.color2) || "#eaf1fb"})`
                : "background-image:none";
            })()
          : cssColor(state.backgroundColor) ? "background-image:none" : "",
      ].filter(Boolean);
      return declarations.join(";");
    };
    const normalDeclarations = stateDeclarations(currentMenuStyles.normal);
    const hoverDeclarations = stateDeclarations(currentMenuStyles.hover);
    const activeDeclarations = stateDeclarations(currentMenuStyles.active);
    const submenuNormalDeclarations = stateDeclarations(currentSubmenuStyles.normal);
    const submenuHoverDeclarations = stateDeclarations(currentSubmenuStyles.hover);
    const submenuActiveDeclarations = stateDeclarations(currentSubmenuStyles.active);
    const previewMenuCss = [
      normalDeclarations ? `${menuSelector} a{${normalDeclarations}}` : "",
      hoverDeclarations ? `${menuSelector} a:hover{${hoverDeclarations}}` : "",
      activeDeclarations ? `${menuSelector} > ul > li:first-child > a{${activeDeclarations}}` : "",
      submenuNormalDeclarations ? `${menuSelector} ul ul a{${submenuNormalDeclarations}}` : "",
      submenuHoverDeclarations ? `${menuSelector} ul ul a:hover{${submenuHoverDeclarations}}` : "",
      submenuActiveDeclarations ? `${menuSelector} > ul > li > ul > li:first-child > a{${submenuActiveDeclarations}}` : "",
      `${menuSelector} a svg{color:var(--builder-menu-item-icon-color, inherit)}`,
    ].filter(Boolean).join("\n");

    return (
      <nav
        {...commonProps}
        className={styles.previewMenu}
        style={{
          ...inlineStyle,
          display: "flex",
          flexDirection: menuDirection,
          justifyContent: menuAlignment,
          width: inlineStyle.width || "100%",
        }}
      >
        {previewMenuCss ? <style>{previewMenuCss}</style> : null}
        <ul
          style={{
            display: "flex",
            flexDirection: menuDirection,
            flexWrap: "nowrap",
            justifyContent: menuAlignment,
            listStyle: "none",
            padding: 0,
            margin: 0,
            gap: 18,
            columnGap:
              getResponsiveValue(node.styles.columnGap, device) ||
              getResponsiveValue(node.styles.gap, device) ||
              "18px",
            rowGap:
              getResponsiveValue(node.styles.rowGap, device) ||
              getResponsiveValue(node.styles.gap, device) ||
              "18px",
            width: "100%",
          }}
        >
          {menuItems.map(renderMenuItem)}
        </ul>

        {menuItems.length === 0 && (
          <span>Menu preview Â· {String(props.menuLocation || "HEADER")}</span>
        )}
      </nav>
    );
  }

  if (node.type === "accordion") {
    const items = Array.isArray(props.items)
      ? (props.items as Array<{ id?: string; title?: string; content?: string; iconName?: string; iconImage?: string }>)
      : [];
    const itemGap = cssLength(props.itemSpacing, "8px");
    const itemRadius = cssLength(props.itemRadius, "6px");
    const headerPadding = cssLength(props.headerPadding, "12px 14px");
    const contentPadding = cssLength(props.contentPadding, "12px 14px");
    const dividerColor = String(props.dividerColor || "#e2e8f0");
    const titleColor = String(props.titleColor || "#0c2f55");
    const itemIconSize = cssLength(props.itemIconSize, "16px");
    const itemIconColor = String(props.itemIconColor || "#3984e8");

    return (
      <div {...commonProps} style={{ ...inlineStyle, display: "flex", flexDirection: "column", gap: itemGap, minWidth: 0 }}>
        {items.map((item, index) => {
          const Icon = item.iconName ? themeIcons[item.iconName] : null;
          const image = safeMediaUrl(String(item.iconImage || ""));
          return (
            <details name={`connect-builder-canvas-accordion-${node.id}`}
              key={item.id || index}
              open={Boolean(props.firstOpen) && index === 0}
              style={{ border: `1px solid ${dividerColor}`, borderRadius: itemRadius, overflow: "hidden", background: String(props.titleBackground || "#f8fafc") }}
            >
              <summary style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: headerPadding, color: titleColor, cursor: "pointer", fontWeight: 600, listStyle: "none" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                  {image ? <img src={image} alt="" style={{ width: itemIconSize, height: itemIconSize, objectFit: "contain" }} /> : Icon ? <Icon size={16} style={{ width: itemIconSize, height: itemIconSize, color: itemIconColor, flex: "0 0 auto" }} /> : null}
                  <span>{item.title || `Item ${index + 1}`}</span>
                </span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div style={{ padding: contentPadding, color: String(props.contentColor || "#334155"), background: String(props.contentBackground || "#ffffff"), borderTop: `1px solid ${dividerColor}` }}>
                <div dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(item.content || "") }} />
              </div>
            </details>
          );
        })}
      </div>
    );
  }
  if (node.type === "toggle") {
    return (
      <details {...commonProps} open={Boolean(props.open)}>
        <summary
          style={{
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          {String(props.title || "Toggle")}
        </summary>
        <div style={{ paddingTop: 10 }} dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.content || "")) }} />
      </details>
    );
  }

  if (node.type === "tabs") {
    const tabs = Array.isArray(props.tabs)
      ? (props.tabs as Array<{ id?: string; title?: string; content?: string; iconName?: string; iconImage?: string }>)
      : [];
    const tabGap = cssLength(props.tabGap, "6px");
    const tabRadius = cssLength(props.tabRadius, "6px");
    const tabPadding = cssLength(props.tabPadding, "9px 14px");
    const tabIconSize = cssLength(props.tabIconSize, "15px");
    const tabIconColor = String(props.tabIconColor || "#334155");
    const alignment = String(props.tabAlignment || "left");
    const justify = alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start";
    const activeIndex = Math.max(0, Math.min(activeTab, Math.max(0, tabs.length - 1)));
    const active = tabs[activeIndex];
    const dividerColor = String(props.tabDividerColor || "#e2e8f0");

    return (
      <div {...commonProps} style={{ ...inlineStyle, minWidth: 0 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: justify, alignItems: "center", gap: tabGap, borderBottom: `1px solid ${dividerColor}` }}>
          {tabs.map((tab, index) => {
            const isActive = activeIndex === index;
            const isHovered = hoveredTab === index && !isActive;
            const Icon = tab.iconName ? themeIcons[tab.iconName] : null;
            const image = safeMediaUrl(String(tab.iconImage || ""));
            return (
              <button
                key={tab.id || index}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(index)}
                onMouseEnter={() => setHoveredTab(index)}
                onMouseLeave={() => setHoveredTab(null)}
                style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, padding: tabPadding, border: `1px solid ${isActive ? String(props.tabActiveBackground || "#0c2f55") : dividerColor}`, borderBottom: isActive ? `2px solid ${String(props.tabActiveBackground || "#0c2f55")}` : `1px solid ${dividerColor}`, borderRadius: `${tabRadius} ${tabRadius} 0 0`, background: String(isActive ? props.tabActiveBackground || "#0c2f55" : isHovered ? props.tabHoverBackground || "#e2e8f0" : props.tabNormalBackground || "#f1f5f9"), color: String(isActive ? props.tabActiveColor || "#ffffff" : isHovered ? props.tabHoverColor || "#0c2f55" : props.tabNormalColor || "#334155"), fontWeight: isActive ? 700 : 500, cursor: "pointer" }}
              >
                {image ? <img src={image} alt="" style={{ width: tabIconSize, height: tabIconSize, objectFit: "contain" }} /> : Icon ? <Icon size={15} aria-hidden="true" style={{ width: tabIconSize, height: tabIconSize, color: tabIconColor }} /> : null}
                {tab.title || `Tab ${index + 1}`}
              </button>
            );
          })}
        </div>
        <div role="tabpanel" style={{ padding: cssLength(props.tabContentPadding, "14px"), color: String(props.tabContentColor || "#334155"), background: String(props.tabContentBackground || "#ffffff"), border: `1px solid ${dividerColor}`, borderTop: 0, minWidth: 0 }}>
          <div dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(active?.content || "") }} />
        </div>
      </div>
    );
  }
  if (node.type === "lead-generation-form") {
    return <div {...commonProps}><LeadGenerationForm preview /></div>;
  }

  if (node.type === "form") {
    const formId = String(props.formId || "").trim();
    if (formId) {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(formId)) {
        return (
          <div {...commonProps} className={styles.previewPlaceholder}>
            Form configuration is invalid.
          </div>
        );
      }

      const previewDraft = builderFormPreview?.formId === formId
        ? builderFormPreview.draft
        : undefined;

      return (
        <div {...commonProps}>
          <PublicShortcodeWidget
            key={`${node.id}:${formId}`}
            formId={formId}
            preview
            previewData={previewDraft}
          />
        </div>
      );
    }

    const fields = Array.isArray(props.fields)
      ? (props.fields as Array<{
          id?: string;
          type?: string;
          label?: string;
          name?: string;
          required?: boolean;
          placeholder?: string;
        }>)
      : [];

    if (!fields.length) {
      return (
        <div {...commonProps} className={styles.previewPlaceholder}>
          Choose a published form in the Content panel.
        </div>
      );
    }

    return (
      <form {...commonProps} onSubmit={(event) => event.preventDefault()}>
        {fields.map((field, index) => (
          <label
            key={field.id || index}
            style={{
              display: "block",
              marginBottom: 12,
              fontSize: 13,
            }}
          >
            <span>{field.label || "Field"}</span>

            {field.type === "textarea" ? (
              <textarea
                placeholder={field.placeholder}
                required={Boolean(field.required)}
                style={{
                  ...CONTROL_STYLE,
                  display: "block",
                  marginTop: 5,
                  minHeight: 75,
                }}
              />
            ) : (
              <input
                type={
                  ["email", "tel", "number", "url", "password"].includes(
                    String(field.type),
                  )
                    ? String(field.type)
                    : "text"
                }
                name={field.name}
                placeholder={field.placeholder}
                required={Boolean(field.required)}
                style={{
                  ...CONTROL_STYLE,
                  display: "block",
                  marginTop: 5,
                }}
              />
            )}
          </label>
        ))}

        <button
          type="submit"
          style={{
            ...BUTTON_STYLE,
            background: "#0c2f55",
            color: "#fff",
          }}
        >
          {String(props.submitText || "Submit")}
        </button>
      </form>
    );
  }

  if (node.type === "counter") {
    const showSeparator =
      props.thousandSeparator !== false &&
      props.thousandSeparator !== "no" &&
      props.thousandSeparator !== "false";
    const counterTitleTag = (["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"] as const)
      .find((tag) => tag === props.titleTag) || "div";
    return (
      <div {...commonProps}>
        <strong
          style={{
            display: "block",
            fontSize: cssLength(props.numberFontSize, "28px"),
            fontWeight: String(props.numberFontWeight || "700"),
            color: String(props.numberColor || ""),
          }}
        >
          {String(props.prefix || "")}
          {formatBuilderCounterNumber(Number(props.end ?? 0), showSeparator, String(props.thousandSeparatorChar || ""))}
          {String(props.suffix || "")}
        </strong>
        {props.title
          ? createElement(
              counterTitleTag,
              {
                style: {
                  fontSize: cssLength(props.titleFontSize, "16px"),
                  fontWeight: String(props.titleFontWeight || "400"),
                  color: String(props.titleColor || ""),
                },
              },
              String(props.title),
            )
          : null}
      </div>
    );
  }

  if (node.type === "progress") {
    const percent = Math.min(100, Math.max(0, Number(props.percentage || 0)));
    const progressTitleTag = (["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"] as const)
      .find((tag) => tag === props.titleTag) || "span";
    const showPercentage = props.displayPercentage !== false;
    const progressColor = String(props.barColor || getBuilderProgressColor(props.progressType));

    return (
      <div {...commonProps}>
        {props.titleDisplay !== false
          ? createElement(
              progressTitleTag,
              { style: { color: String(props.titleColor || "#0c2f55") } },
              String(props.title || "Progress"),
            )
          : null}
        <div
          style={{
            height: cssLength(props.barHeight, "9px"),
            borderRadius: cssLength(props.barBorderRadius, "20px"),
            background: String(props.barBackgroundColor || "#e2e8f0"),
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${percent}%`,
              background: progressColor,
              color: String(props.percentageColor || "#ffffff"),
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              overflow: "hidden",
              whiteSpace: "nowrap",
            }}
          >
            <span>{String(props.innerText || "")}</span>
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
    const starSize = cssLength(isRatingWidget ? props.iconSize : props.starSize, "20px");
    const starColor = String(isRatingWidget ? props.iconColor || "#f5a623" : props.starColor || "#f59e0b");
    const emptyColor = String(isRatingWidget ? props.iconUnmarkedColor || "#d3d3d3" : props.emptyColor || "#dbe3ed");
    const icon = isRatingWidget && props.ratingIcon === "heart" ? "♥" : "★";
    const alignment = isRatingWidget ? String(props.iconAlignment || "left") : "left";
    const justifyContent = alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start";
    return (
      <div {...commonProps} style={{ ...inlineStyle, display: "inline-flex", alignItems: "center", justifyContent, gap: cssLength(isRatingWidget ? props.iconGap : "2px", "2px"), color: starColor, fontSize: starSize, lineHeight: 1 }}>
        {Array.from({ length: maximum }, (_, index) => {
          const fill = Math.max(0, Math.min(1, rating - index)) * 100;
          return <span key={`${node.id}-star-${index}`} style={{ background: `linear-gradient(90deg, ${starColor} ${fill}%, ${emptyColor} ${fill}%)`, backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent" }}>{icon}</span>;
        })}
        {props.showValue ? <small style={{ marginLeft: 6, color: inlineStyle.color || "#64748b", fontSize: 12 }}>{rating.toFixed(1)} / {maximum}</small> : null}
      </div>
    );
  }

  if (node.type === "testimonial") {
    return (
      <blockquote {...commonProps}>
        <div dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.quote || "")) }} />
        <strong>{String(props.name || "")}</strong>
        <small>{String(props.role || "")}</small>
      </blockquote>
    );
  }

  if (node.type === "price-table") {
    const features = Array.isArray(props.features) ? props.features : [];
    const featured = Boolean(props.featured);

    return (
      <div
        {...commonProps}
        style={{
          border: featured ? "2px solid #3984e8" : "1px solid #e2e8f0",
          borderRadius: 9,
          padding: 20,
          textAlign: "center",
          ...inlineStyle,
        }}
      >
        {featured ? <span style={{ display: "inline-block", marginBottom: 10, padding: "4px 10px", borderRadius: 999, background: "#3984e8", color: "#ffffff", fontSize: 11, fontWeight: 700 }}>Featured</span> : null}
        <h3>{String(props.title || "Plan")}</h3>
        <strong style={{ fontSize: 30 }}>
          {String(props.currency || "â‚¹")}
          {String(props.price || "0")}
        </strong>
        <small> / {String(props.period || "month")}</small>

        <ul>
          {features.map((feature, index) => (
            <li key={index}>{String(feature)}</li>
          ))}
        </ul>

        <a href={String(props.buttonUrl || "#")}>
          {String(props.buttonText || "Choose Plan")}
        </a>
      </div>
    );
  }

  if (node.type === "call-to-action") {
    return (
      <div {...commonProps}>
        <h3>{String(props.title || "")}</h3>
        <div dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.description || "")) }} />
        <a href={String(props.buttonUrl || "#")}>
          {String(props.buttonText || "Learn More")}
        </a>
      </div>
    );
  }

  if (node.type === "slides") {
    const rawSlides = Array.isArray(props.slides) ? props.slides : [];
    const slides: BannerSliderSlide[] = rawSlides.flatMap((item, index) => {
      if (!item || typeof item !== "object") return [];
      const entry = item as Record<string, unknown>;
      const rawButtons = Array.isArray(entry.buttons) ? entry.buttons : [];
      return [{
        id: typeof entry.id === "string" ? entry.id : String(index),
        heading: typeof entry.heading === "string" ? entry.heading : "",
        descriptionHtml: sanitizeHtml(
          typeof entry.description === "string"
            ? entry.description
            : typeof entry.content === "string"
              ? entry.content
              : "",
          {
            allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "a", "h3", "h4"],
            allowedAttributes: { a: ["href", "target", "rel"] },
            allowedSchemes: ["http", "https", "mailto", "tel"],
            allowProtocolRelative: false,
          },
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

    return slides.length ? (
      <BannerSlider
        id={node.advanced?.cssId || undefined}
        className={node.advanced?.cssClasses || undefined}
        style={inlineStyle}
        slides={slides}
        autoplay={props.autoplay !== false}
        autoplayDelay={Number(props.autoplayDelay || 5000)}
        navigation={props.navigation !== false}
        pagination={props.pagination !== false}
        transition={String(props.transition || "slide")}
      />
    ) : (
      <div {...commonProps} className={styles.imagePlaceholder}>
        Add slides from the Content panel
      </div>
    );
  }

  if (
    node.type === "image-carousel" ||
    node.type === "media-carousel" ||
    node.type === "loop-carousel"
  ) {
    if (node.type === "loop-carousel") {
      const itemCount = Math.min(6, Math.max(1, Math.floor(Number(props.count) || 3)));
      const slidesPerView = Math.min(6, Math.max(1, Number(props.slidesPerView) || 3));
      return (
        <div
          {...commonProps}
          style={{
            ...inlineStyle,
            display: widgetDisplay("flex"),
            flexDirection: "row",
            flexWrap: "nowrap",
            gap: inlineStyle.gap || 12,
            overflowX: "auto",
          }}
        >
          {Array.from({ length: itemCount }, (_, index) => (
            <article
              key={index}
              style={{
                boxSizing: "border-box",
                flex: `0 0 calc((100% - ${(slidesPerView - 1) * 12}px) / ${slidesPerView})`,
                minWidth: 0,
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                padding: 10,
              }}
            >
              <div style={{ height: 70, marginBottom: 8, background: "#e2e8f0" }} />
              <strong>Post preview {index + 1}</strong>
              <p style={{ fontSize: 12 }}>Dynamic post content preview.</p>
            </article>
          ))}
        </div>
      );
    }

    const rawItems =
      node.type === "image-carousel" ? props.images : props.items;

    const items = Array.isArray(rawItems)
      ? (rawItems as Array<
          string | { url?: string; src?: string; alt?: string }
        >)
      : [];

    return (
      <div
        {...commonProps}
        style={{
          ...inlineStyle,
          display: widgetDisplay("flex"),
          flexDirection: inlineStyle.flexDirection || "row",
          alignItems: inlineStyle.alignItems || "stretch",
          justifyContent: inlineStyle.justifyContent || "flex-start",
          flexWrap: inlineStyle.flexWrap || "nowrap",
          gap: inlineStyle.gap || 12,
          overflowX: (inlineStyle.overflow || "auto") as CSSProperties["overflowX"],
        }}
      >
        {items.map((item, index) => {
          const url =
            typeof item === "string" ? item : item.url || item.src || "";

          return url ? (
            <img
              key={index}
              src={safeMediaUrl(url)}
              alt={typeof item === "string" ? "" : item.alt || ""}
              style={{
                width: "100%",
                maxWidth: 240,
                objectFit: "cover",
              }}
            />
          ) : null;
        })}

        {items.length === 0 && (
          <div className={styles.imagePlaceholder}>Add carousel images</div>
        )}
      </div>
    );
  }

  if (
    node.type === "posts" ||
    node.type === "loop-grid" ||
    node.type === "post-tabs"
  ) {
    const postCards = Array.from(
      { length: Math.min(6, Math.max(1, Math.floor(Number(props.count) || 3))) },
      (_, index) => (
        <article
          key={index}
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 6,
            overflow: "hidden",
            padding: 10,
          }}
        >
          <div style={{ height: 70, marginBottom: 8, background: "#e2e8f0" }} />
          <strong>Post preview {index + 1}</strong>
          <p style={{ fontSize: 12 }}>Dynamic post content preview.</p>
        </article>
      ),
    );

    if (node.type === "post-tabs") {
      const tabs = Array.isArray(props.tabs)
        ? (props.tabs as Array<{ id?: string; title?: string }>)
        : [];
      const selectedTab = Math.min(activeTab, Math.max(0, tabs.length - 1));
      const columns = Math.min(6, Math.max(1, Number(props.columns) || 2));
      return (
        <div {...commonProps} style={{ ...inlineStyle, display: "block" }}>
          <div role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
            {tabs.map((tab, index) => (
              <button
                key={tab.id || index}
                type="button"
                role="tab"
                aria-selected={selectedTab === index}
                onClick={() => setActiveTab(index)}
                style={{
                  ...BUTTON_STYLE,
                  background: selectedTab === index ? "#0c2f55" : "#f1f5f9",
                  color: selectedTab === index ? "#ffffff" : "#334155",
                }}
              >
                {tab.title || `Tab ${index + 1}`}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            style={{
              display: widgetDisplay("grid"),
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap: inlineStyle.gap || 12,
            }}
          >
            {postCards}
          </div>
        </div>
      );
    }

    return (
      <div
        {...commonProps}
        style={{
          ...inlineStyle,
          display: widgetDisplay("grid"),
          gridTemplateColumns: inlineStyle.gridTemplateColumns || `repeat(${Math.max(
            1,
            Number(props.columns || 3),
          )}, minmax(0, 1fr))`,
          flexDirection: inlineStyle.flexDirection || "row",
          flexWrap: inlineStyle.flexWrap || "wrap",
          alignItems: inlineStyle.alignItems || "stretch",
          justifyContent: inlineStyle.justifyContent || "flex-start",
          gap: inlineStyle.gap || 12,
        }}
      >
        {postCards}
      </div>
    );
  }

  if (node.type === "post-title") {
    const tag = String(props.htmlTag || "h1");
    const text = String(props.fallbackText || "Current Post Title");
    const headingStyle = { ...inlineStyle };
    switch (tag) {
      case "h2": return <h2 {...commonProps} style={headingStyle}>{text}</h2>;
      case "h3": return <h3 {...commonProps} style={headingStyle}>{text}</h3>;
      case "h4": return <h4 {...commonProps} style={headingStyle}>{text}</h4>;
      case "h5": return <h5 {...commonProps} style={headingStyle}>{text}</h5>;
      case "h6": return <h6 {...commonProps} style={headingStyle}>{text}</h6>;
      default: return <h1 {...commonProps} style={headingStyle}>{text}</h1>;
    }
  }

  if (node.type === "post-content" || node.type === "post-excerpt") {
    return (
      <div {...commonProps} className={`${styles.previewText} ${advancedClass}`}>
        {node.type === "post-content"
          ? "Current post content will appear here."
          : "Current post excerpt will appear here."}
      </div>
    );
  }

  if (node.type === "post-info") {
    const info = [
      props.showDate !== false ? "Post date" : "",
      props.showAuthor !== false ? "Author" : "",
      props.showCategories !== false ? "Category" : "",
      props.showComments ? "0 Comments" : "",
    ].filter(Boolean);
    return <div {...commonProps}>{info.join(" · ") || String(props.fallbackText || "Post metadata")}</div>;
  }

  if (node.type === "author-box") {
    const imageUrl = props.showImage !== false ? safeMediaUrl(String(props.authorImage || "")) : "";
    return (
      <div {...commonProps} style={{ ...inlineStyle, display: "flex", alignItems: "center", gap: 14 }}>
        {props.showImage !== false ? (
          imageUrl
            ? (
                <img src={imageUrl} alt="" style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }} />
              )
            : <span aria-hidden="true" style={{ width: 64, height: 64, borderRadius: "50%", background: "#e2e8f0" }} />
        ) : null}
        <div>
          {props.showName !== false ? <strong>{String(props.authorName || "Author")}</strong> : null}
          {props.authorRole ? <div>{String(props.authorRole)}</div> : null}
          {props.showBio !== false ? <div dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.authorBio || "Author biography")) }} /> : null}
        </div>
      </div>
    );
  }

  if (node.type === "post-navigation") {
    return (
      <nav {...commonProps} style={{ ...inlineStyle, display: "flex", justifyContent: "space-between", gap: 12 }}>
        {props.showPrevious !== false ? <span>← {String(props.previousText || "Previous Post")}</span> : <span />}
        {props.showNext !== false ? <span>{String(props.nextText || "Next Post")} →</span> : null}
      </nav>
    );
  }

  if (node.type === "archive-title") {
    return <h1 {...commonProps}>{String(props.title || "Archive")}</h1>;
  }

  if (node.type === "archive-description") {
    return <div {...commonProps} dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(props.description || "Archive description will appear here.")) }} />;
  }

  if (node.type === "pagination") {
    return (
      <nav {...commonProps} aria-label="Pagination" style={{ ...inlineStyle, display: "flex", alignItems: "center", gap: 8 }}>
        <button type="button" style={BUTTON_STYLE}>{String(props.previousText || "Previous")}</button>
        <span aria-current="page">1</span>
        <button type="button" style={BUTTON_STYLE}>{String(props.nextText || "Next")}</button>
      </nav>
    );
  }

  if (node.type === "flip-box") {
    const showingBack = hovered || flipBoxOpen;
    return (
      <div
        {...commonProps}
        onClick={() => setFlipBoxOpen((open) => !open)}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") setFlipBoxOpen((open) => !open);
        }}
        style={{ ...inlineStyle, minHeight: inlineStyle.minHeight || 180, cursor: "pointer" }}
      >
        <strong>{String(showingBack ? props.backTitle || "Back Title" : props.frontTitle || "Front Title")}</strong>
        <div dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(String(showingBack ? props.backDescription || "Back description" : props.frontDescription || "Front description")) }} />
        {showingBack ? (
          <span className={styles.previewButton}>{String(props.backButtonText || "Learn More")}</span>
        ) : (
          <small>{String(props.flipHint || "Hover or click to flip")}</small>
        )}
      </div>
    );
  }

  if (node.type === "countdown") {
    const targetTime = new Date(String(props.date || "")).getTime();
    const remaining = countdownNow && Number.isFinite(targetTime)
      ? Math.max(0, targetTime - countdownNow)
      : 0;
    const units = [
      { key: "showDays", label: "Days", value: Math.floor(remaining / 86400000) },
      { key: "showHours", label: "Hours", value: Math.floor((remaining / 3600000) % 24) },
      { key: "showMinutes", label: "Minutes", value: Math.floor((remaining / 60000) % 60) },
      { key: "showSeconds", label: "Seconds", value: Math.floor((remaining / 1000) % 60) },
    ].filter((unit) => props[unit.key] !== false);
    return (
      <div {...commonProps} style={{ ...inlineStyle, display: "flex", gap: 10, flexWrap: "wrap" }}>
        {targetTime <= countdownNow && countdownNow !== 0 ? (
          String(props.expiredText || "The offer has ended.")
        ) : units.map((unit) => (
          <div key={unit.key} style={{ minWidth: 60, padding: 10, textAlign: "center", background: "#f1f5f9", borderRadius: 6 }}>
            <strong style={{ display: "block", fontSize: 22 }}>{String(unit.value).padStart(2, "0")}</strong>
            <small>{unit.label}</small>
          </div>
        ))}
      </div>
    );
  }

  if (node.type === "animated-headline") {
    const words = Array.isArray(props.animatedText)
      ? props.animatedText.filter((word): word is string => typeof word === "string" && word.length > 0)
      : [];
    const word = words.length ? words[animatedWordIndex % words.length] : "Animated text";
    return (
      <div {...commonProps}>
        {String(props.beforeText || "")} <strong>{word}</strong> {String(props.afterText || "")}
      </div>
    );
  }

  if (node.type === "share-buttons") {
    const networks = Array.isArray(props.networks) ? props.networks : [];
    const labels: Record<string, string> = {
      facebook: "Facebook",
      x: "X",
      linkedin: "LinkedIn",
      whatsapp: "WhatsApp",
      copy: "Copy link",
    };
    return (
      <div {...commonProps} style={{ ...inlineStyle, display: "flex", flexWrap: "wrap", gap: 8 }}>
        {networks.map((network) => {
          const name = String(network);
          return (
            <span key={name} style={{ ...BUTTON_STYLE, borderRadius: props.shape === "circle" ? "50%" : props.shape === "square" ? 0 : 6 }}>
              {props.showLabels ? labels[name] || name : (labels[name] || name).slice(0, 1)}
            </span>
          );
        })}
      </div>
    );
  }

  if (node.type === "price-list") {
    const items = Array.isArray(props.items)
      ? (props.items as Array<{ id?: string; title?: string; description?: string; price?: string }>)
      : [];
    return (
      <div {...commonProps}>
        {items.length ? items.map((item, index) => (
          <div key={item.id || index} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid #e2e8f0" }}>
            <div>
              <strong>{item.title || `Item ${index + 1}`}</strong>
              {item.description ? <div style={{ margin: "4px 0 0", color: "#64748b" }} dangerouslySetInnerHTML={{ __html: sanitizeBuilderRichText(item.description) }} /> : null}
            </div>
            <strong>{item.price || ""}</strong>
          </div>
        )) : <div className={styles.previewPlaceholder}>Add price list items in the Content panel</div>}
      </div>
    );
  }

  if (node.type === "login-form") {
    return (
      <form {...commonProps} onSubmit={(event) => event.preventDefault()}>
        <label style={{ display: "block", marginBottom: 12 }}>
          {String(props.usernameLabel || "Username or Email")}
          <input type="text" autoComplete="username" style={{ ...CONTROL_STYLE, display: "block", marginTop: 5 }} />
        </label>
        <label style={{ display: "block", marginBottom: 12 }}>
          {String(props.passwordLabel || "Password")}
          <input type="password" autoComplete="current-password" style={{ ...CONTROL_STYLE, display: "block", marginTop: 5 }} />
        </label>
        {props.rememberMe !== false ? <label style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}><input type="checkbox" /> Remember me</label> : null}
        <button type="submit" style={BUTTON_STYLE}>{String(props.submitText || "Log In")}</button>
      </form>
    );
  }

  if (node.type === "breadcrumbs") {
    return (
      <nav {...commonProps}>
        {props.showHome !== false ? <>Home {String(props.separator || "/")} </> : null}
        Current Page
      </nav>
    );
  }

  if (node.type === "google-maps") {
    const address = String(props.address || "").trim();
    const zoom = Math.max(1, Math.min(21, Math.floor(Number(props.zoom) || 14)));
    return address ? (
      <iframe
        {...commonProps}
        title="Google Maps preview"
        loading="lazy"
        src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&z=${zoom}&output=embed`}
        style={{ ...inlineStyle, width: inlineStyle.width || "100%", height: cssLength(props.height, "350px"), border: 0 }}
      />
    ) : (
      <div {...commonProps} className={styles.previewPlaceholder}>Add a map address in Content.</div>
    );
  }

  if (node.type === "lottie") {
    return (
      <div {...commonProps} style={{ ...inlineStyle, width: inlineStyle.width || "100%", minWidth: 0 }}>
        <BuilderLottiePlayer
          src={String(props.url || "")}
          autoplay={props.autoplay !== false}
          loop={props.loop !== false}
          speed={Number(props.speed ?? 1)}
          mode={String(props.mode || "forward") as "forward" | "reverse" | "bounce"}
          style={{ width: "100%", height: cssLength(props.height, "240px") }}
        />
      </div>
    );
  }

  if (node.type === "html") {
    const htmlPreview = sanitizeHtml(String(props.html || ""), { allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "figure", "figcaption"], allowedAttributes: { ...sanitizeHtml.defaults.allowedAttributes, "*": ["class", "style"], a: ["href", "target", "rel"], img: ["src", "alt", "title", "width", "height"] }, allowedSchemes: ["http", "https", "mailto", "tel"], allowProtocolRelative: false });
    return <div {...commonProps} dangerouslySetInnerHTML={{ __html: htmlPreview || '<span style="color:#94a3b8">Paste HTML in Content tab</span>' }} />;
  }

  if (node.type === "shortcode") {
    return (
      <div {...commonProps}>
        <PublicShortcodeWidget code={String(props.shortcode || "")} preview />
      </div>
    );
  }

  if (node.type === "site-title") {
    return <strong {...commonProps}>{getNodeText(node)}</strong>;
  }

  return (
    <div {...commonProps} className={styles.previewPlaceholder}>
      {getNodeText(node)}
    </div>
  );
}

/* -------------------------------------------------------
   Drag & Drop Components
------------------------------------------------------- */

/* eslint-disable react-hooks/refs -- @dnd-kit drag bindings are consumed by JSX as documented. */
function PaletteWidget({
  widget,
  onAdd,
}: {
  widget: (typeof BUILDER_WIDGETS)[number];
  onAdd: () => void;
}) {
  const WidgetIcon =
    LucideIcons[widget.icon as keyof typeof LucideIcons] as typeof LayoutGrid;
  const drag = useDraggable({
    id: `palette:${widget.type}`,
    data: {
      kind: "widget",
      widgetType: widget.type,
    },
  });

  return (
    <button
      ref={drag.setNodeRef}
      type="button"
      className={styles.widgetButton}
      style={{
        opacity: drag.isDragging ? 0.4 : 1,
        transform: CSS.Transform.toString(drag.transform),
        touchAction: "none",
      }}
      {...drag.listeners}
      {...drag.attributes}
      onClick={onAdd}
      title={widget.description}
    >
      <span className={styles.widgetIcon}>
        <WidgetIcon size={18} />
      </span>
      <span>{widget.label}</span>
    </button>
  );
}
/* eslint-enable react-hooks/refs */

function DropArea({
  id,
  children,
  className,
  style,
}: {
  id: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `drop:${id}`,
    data: {
      kind: "container",
      parentId: id === "root" ? null : id,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={className}
      data-over={isOver ? "true" : "false"}
      style={{
        minHeight: 30,
        outline: isOver ? "2px dashed #3984e8" : undefined,
        outlineOffset: 3,
        transition: "outline .12s ease",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// LEGACY_WIDGET_DRAG_DROP_V3
/* eslint-disable react-hooks/refs -- @dnd-kit sortable bindings are consumed by JSX as documented. */
function SortableCanvasNode({
  node,
  selectedId,
  device,
  builderFormPreview,
  parentNode,
  onSelect,
  onContextMenu,
  onAddLayout,
  onDelete,
  onResizeContainers,
}: {
  node: BuilderNode;
  selectedId: string | null;
  device: BuilderDevice;
  builderFormPreview?: { formId: string; draft: BuilderFormPreviewDraft } | null;
  parentNode?: BuilderNode | null;
  onSelect: (id: string) => void;
  onContextMenu: (id: string, x: number, y: number) => void;
  onAddLayout: (parentId: string) => void;
  onDelete: (id: string) => void;
  onResizeContainers: (parentId: string, firstId: string, secondId: string, firstPercent: number, secondPercent: number) => void;
}) {
  const locked = Boolean(node.locked || node.advanced?.locked);
  const sortable = useSortable({
    id: node.id,
    disabled: locked,
    data: { kind: "node", nodeId: node.id, nodeType: node.type },
  });
  const selected = selectedId === node.id;
  const [layoutHovered, setLayoutHovered] = useState(false);
  const children = node.children || [];
  const isLayout = LAYOUT_TYPES.has(node.type);
  const parentResizeStyle = parentNode ? getNodeInlineStyle(parentNode, device) : null;
  const parentResizeDirection = String(
    parentResizeStyle?.flexDirection || (parentNode?.type === "row" ? "row" : "column"),
  );
  const parentResizeDisplay = String(parentResizeStyle?.display || "flex");
  const nodeIndexInParent = parentNode?.children?.findIndex((child) => child.id === node.id) ?? -1;
  const nextContainerSibling = nodeIndexInParent >= 0 ? parentNode?.children?.[nodeIndexInParent + 1] : undefined;
  const canResizeContainer = Boolean(
    node.type === "container" &&
    !locked &&
    parentNode &&
    !parentNode.locked &&
    !parentNode.advanced?.locked &&
    parentResizeDisplay === "flex" &&
    parentResizeDirection.startsWith("row") &&
    nextContainerSibling?.type === "container" &&
    !nextContainerSibling.locked &&
    !nextContainerSibling.advanced?.locked,
  );
  const containerResizeState = useRef<{
    pointerId: number;
    startX: number;
    availableWidth: number;
    firstWidth: number;
    totalWidth: number;
    firstElement: HTMLElement;
    secondElement: HTMLElement;
    firstStyle: string | null;
    secondStyle: string | null;
    reverse: boolean;
    moved: boolean;
  } | null>(null);

  const beginContainerResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canResizeContainer || !parentNode) return;
    const firstElement = event.currentTarget.closest<HTMLElement>("[data-builder-node-id]");
    const secondElement = firstElement?.nextElementSibling as HTMLElement | null;
    if (
      !firstElement ||
      !secondElement ||
      secondElement.dataset.builderNodeType !== "container" ||
      secondElement.dataset.builderNodeId !== nextContainerSibling?.id
    ) return;
    const parentElement = firstElement.parentElement;
    if (!parentElement) return;
    const firstRect = firstElement.getBoundingClientRect();
    const secondRect = secondElement.getBoundingClientRect();
    const computedParentStyle = window.getComputedStyle(parentElement);
    const paddingLeft = Number.parseFloat(computedParentStyle.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(computedParentStyle.paddingRight) || 0;
    const contentWidth = parentElement.clientWidth - paddingLeft - paddingRight;
    const columnGap = Number.parseFloat(computedParentStyle.columnGap || computedParentStyle.gap || "0") || 0;
    const visibleFlowItems = Array.from(parentElement.children).filter((item) =>
      window.getComputedStyle(item as HTMLElement).display !== "none",
    ).length;
    const availableWidth = contentWidth - columnGap * Math.max(0, visibleFlowItems - 1);
    const totalWidth = firstRect.width + secondRect.width;
    if (availableWidth <= 0 || totalWidth <= 80) return;

    event.preventDefault();
    event.stopPropagation();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Continue without capture if the browser does not allow it.
    }
    containerResizeState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      availableWidth,
      firstWidth: firstRect.width,
      totalWidth,
      firstElement,
      secondElement,
      firstStyle: firstElement.getAttribute("style"),
      secondStyle: secondElement.getAttribute("style"),
      reverse: parentResizeDirection === "row-reverse",
      moved: false,
    };
  };

  const applyContainerResize = (
    current: NonNullable<typeof containerResizeState.current>,
    clientX: number,
  ) => {
    const rawDelta = clientX - current.startX;

    // A pointer press/release is a click, not a resize. Require a small,
    // intentional horizontal drag before touching either container's style.
    if (!current.moved && Math.abs(rawDelta) < 3) return;

    current.moved = true;
    const delta = current.reverse ? -rawDelta : rawDelta;
    const minimum = Math.min(64, current.totalWidth / 3);
    const firstWidth = Math.max(minimum, Math.min(current.totalWidth - minimum, current.firstWidth + delta));
    const secondWidth = current.totalWidth - firstWidth;
    current.firstElement.style.width = `${firstWidth}px`;
    current.firstElement.style.flex = `0 0 ${firstWidth}px`;
    current.secondElement.style.width = `${secondWidth}px`;
    current.secondElement.style.flex = `0 0 ${secondWidth}px`;
  };

  const moveContainerResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = containerResizeState.current;
    if (!current || current.pointerId !== event.pointerId) return;
    event.preventDefault();
    event.stopPropagation();
    applyContainerResize(current, event.clientX);
  };

  const restoreContainerResize = (current: NonNullable<typeof containerResizeState.current>) => {
    if (current.firstStyle === null) current.firstElement.removeAttribute("style");
    else current.firstElement.setAttribute("style", current.firstStyle);
    if (current.secondStyle === null) current.secondElement.removeAttribute("style");
    else current.secondElement.setAttribute("style", current.secondStyle);
  };

  const finishContainerResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = containerResizeState.current;
    if (!current || current.pointerId !== event.pointerId || !parentNode) return;
    event.preventDefault();
    event.stopPropagation();

    // Pointer-up can be the only event containing the final position. Apply
    // it here as well, while still ignoring a normal click with no drag.
    applyContainerResize(current, event.clientX);
    const finalFirstWidth = current.firstElement.getBoundingClientRect().width;
    const hasMeaningfulResize = current.moved && Math.abs(finalFirstWidth - current.firstWidth) >= 0.5;

    if (!hasMeaningfulResize) {
      restoreContainerResize(current);
      containerResizeState.current = null;
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // The browser may already have released capture.
      }
      return;
    }

    const firstPercent = finalFirstWidth / current.availableWidth * 100;
    const secondPercent = current.secondElement.getBoundingClientRect().width / current.availableWidth * 100;
    restoreContainerResize(current);
    containerResizeState.current = null;
    onResizeContainers(parentNode.id, node.id, nextContainerSibling?.id || "", firstPercent, secondPercent);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // The browser may already have released capture.
    }
  };

  const cancelContainerResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = containerResizeState.current;
    if (!current || current.pointerId !== event.pointerId) return;
    restoreContainerResize(current);
    containerResizeState.current = null;
  };  const deviceStyles = resolveBuilderStyles(node.styles, device);
  const layoutDisplay =
    getResponsiveValue(deviceStyles.display, device) ||
    (node.type === "grid" ? "grid" : "flex");
  const layoutDirection =
    getResponsiveValue(deviceStyles.direction, device) ||
    (node.type === "row" ? "row" : "column");
  const sortingStrategy =
    layoutDisplay === "grid"
      ? rectSortingStrategy
      : layoutDisplay === "flex" && layoutDirection.startsWith("row")
        ? horizontalListSortingStrategy
        : verticalListSortingStrategy;
  const previewBackground = resolveBuilderStyles(node.styles, device).background;
  const backgroundSlides =
    isLayout && previewBackground?.type === "slideshow"
      ? previewBackground.slideshow || []
      : [];
  const backgroundVideo =
    isLayout && previewBackground?.type === "video"
      ? String(previewBackground.videoUrl || "")
      : "";
  const hasBackgroundMedia = backgroundSlides.length > 0 || Boolean(backgroundVideo);
  const containerChildrenStyle = isLayout ? getContainerChildrenStyle(node, device) : null;
  const isVerticalFlexLayout = Boolean(
    containerChildrenStyle?.display === "flex" &&
    String(containerChildrenStyle.flexDirection || "column").startsWith("column")
  );
  const containerPreviewStyle = getContainerPreviewStyle(node, device);
  if (layoutHovered) {
    Object.assign(
      containerPreviewStyle,
      builderInteractionStyleCss(
        resolveBuilderStyleInteraction(deviceStyles, "hover"),
        device,
      ),
    );
  }
  if (hasBackgroundMedia) {
    containerPreviewStyle.position = containerPreviewStyle.position || "relative";
    containerPreviewStyle.isolation = "isolate";
  }
  const toolbarWidth = getCanvasWidthIndicator(node, device, parentNode);
  const toolbarHeight = getCanvasHeightIndicator(node, device);
  const toolbarDimensions = [
    toolbarWidth ? `Width ${toolbarWidth.label}` : "",
    toolbarHeight ? `Height ${toolbarHeight.label}` : "",
  ].filter(Boolean);

  return (
    <div
      ref={sortable.setNodeRef}
      {...(!isLayout ? sortable.attributes : {})}
      {...(!isLayout ? sortable.listeners : {})}

      data-builder-node-type={node.type}
      data-builder-node-id={node.id}
      className={`${styles.canvasNode} ${
        selected ? styles.canvasNodeSelected : ""
      } ${sortable.isDragging ? styles.canvasNodeDragging : ""}`}
      style={{
        ...getCanvasFlexItemStyle(node, device, parentNode),
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
        opacity: node.enabled ? 1 : 0.45,
        cursor: locked ? "not-allowed" : sortable.isDragging ? "grabbing" : "grab",
        touchAction: "pan-y",
      }}
      onMouseEnter={() => { if (isLayout) setLayoutHovered(true); }}
      onMouseLeave={() => { if (isLayout) setLayoutHovered(false); }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target instanceof Element && event.target.closest("a")) {
          event.preventDefault();
        }
        onSelect(node.id);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onContextMenu(node.id, event.clientX, event.clientY);
      }}
    >
      {isLayout ? (
        <div
          className={styles.nodeToolbar}
          role="toolbar"
          aria-label={`${node.label} layout actions`}
        >
          <span className={styles.nodeToolbarActions}>
            <button
              type="button"
              title={`Add a container inside ${node.label}`}
              aria-label={`Add a container inside ${node.label}`}
              disabled={locked}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onAddLayout(node.id);
              }}
            >
              <Plus size={13} />
            </button>
          </span>

          <button
            type="button"
            className={styles.layoutToolbarDrag}
            title={locked ? "Element locked" : "Drag to move"}
            aria-label={locked ? "Element locked" : `Move ${node.label}`}
            disabled={locked}
            {...sortable.attributes}
            {...sortable.listeners}
            onClick={(event) => event.stopPropagation()}
          >
            <Move size={13} aria-hidden="true" />
          </button>
          <span
            className={styles.layoutToolbarLabel}
            title={[node.label, ...toolbarDimensions].filter(Boolean).join(" · ")}
          >
            {node.label || node.type}
          </span>
          <span className={styles.nodeToolbarActions}>
            <button
              type="button"
              title={`Delete ${node.label}`}
              aria-label={`Delete ${node.label}`}
              disabled={locked}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onDelete(node.id);
              }}
            >
              <Trash2 size={13} />
            </button>
          </span>
        </div>
      ) : (
        <button
          type="button"
          className={styles.widgetEditButton}
          title={`Edit ${node.label}`}
          aria-label={`Edit ${node.label}`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onSelect(node.id);
          }}
        >
          <LucideIcons.Pencil size={14} aria-hidden="true" />
        </button>
      )}
      {canResizeContainer ? (
        <button
          type="button"
          className={`${styles.containerResizeHandle}${parentResizeDirection === "row-reverse" ? ` ${styles.containerResizeHandleReverse}` : ""}`}
          role="separator"
          aria-orientation="vertical"
          aria-label={`Resize ${node.label || "Container"} width`}
          title="Drag to resize this Container"
          onPointerDown={beginContainerResize}
          onPointerMove={moveContainerResize}
          onPointerUp={finishContainerResize}
          onPointerCancel={cancelContainerResize}
          onClick={(event) => { event.preventDefault(); event.stopPropagation(); }}
        />
      ) : null}
      {isLayout ? (
        <div
          className={node.type === "section" ? styles.previewSection : styles.nodePreview}
          style={containerPreviewStyle}
        >
          {backgroundSlides.length ? (
            <BuilderBackgroundSlideshow
              slides={backgroundSlides}
              duration={previewBackground?.slideshowDuration}
              transitionDuration={previewBackground?.slideshowTransitionDuration}
            />
          ) : null}
          {backgroundVideo ? (
            <BuilderBackgroundVideo
              url={backgroundVideo}
              start={previewBackground?.videoStart}
              end={previewBackground?.videoEnd}
              loop={previewBackground?.videoLoop ?? true}
              muted={previewBackground?.videoMute ?? true}
            />
          ) : null}
          <DropArea
            id={node.id}
            className={styles.nestedDropArea}
            style={isVerticalFlexLayout
              ? {
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  minHeight: "100%",
                  ...(hasBackgroundMedia ? { position: "relative", zIndex: 1 } : {}),
                }
              : hasBackgroundMedia ? { position: "relative", zIndex: 1 } : undefined}
          >
            {children.length > 0 ? (
              <SortableContext
                items={children.map((child) => child.id)}
                strategy={sortingStrategy}
              >
                <div
                  className={`${styles.canvasElements} ${styles.containerElements}`}
                  style={containerChildrenStyle || undefined}
                >
                  {children.map((child) => (
                    <SortableCanvasNode
                      key={child.id}
                      node={child}
                      selectedId={selectedId}
                      device={device}
                      builderFormPreview={builderFormPreview}
                      parentNode={node}
                      onSelect={onSelect}
                      onContextMenu={onContextMenu}
                      onAddLayout={onAddLayout}
                      onDelete={onDelete}
                      onResizeContainers={onResizeContainers}
                    />
                  ))}
                </div>
              </SortableContext>
            ) : (
              <div className={styles.emptyContainer}>Drop elements here</div>
            )}
          </DropArea>
        </div>
      ) : (
        <div className={styles.nodePreview}>
          <PreviewNode
            node={node}
            device={device}
            builderFormPreview={builderFormPreview}
          />
        </div>
      )}
    </div>
  );
}
/* eslint-enable react-hooks/refs */

/* eslint-disable react-hooks/refs -- @dnd-kit sortable bindings are consumed by JSX as documented. */
function NavigatorNode({
  node,
  depth,
  selectedId,
  onSelect,
  onDelete,
  onDuplicate,
  onToggleEnabled,
  onToggleLocked,
  onRename,
}: {
  node: BuilderNode;
  depth: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (node: BuilderNode) => void;
  onToggleEnabled: (id: string) => void;
  onToggleLocked: (id: string) => void;
  onRename: (node: BuilderNode) => void;
}) {
  const [expanded, setExpanded] = useState(true);

  const locked = Boolean(node.locked || node.advanced?.locked);

  const sortable = useSortable({
    id: `navigator:${node.id}`,
    disabled: locked,
    data: {
      kind: "node",
      nodeId: node.id,
      nodeType: node.type,
    },
  });

  const hasChildren = Boolean(node.children?.length);

  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
        opacity: sortable.isDragging ? 0.4 : 1,
      }}
    >
      <div
        className={
          selectedId === node.id
            ? styles.navigatorItemActive
            : styles.navigatorItem
        }
        style={{
          paddingLeft: 8 + depth * 14,
          display: "flex",
          alignItems: "center",
          gap: 3,
          opacity: node.enabled ? 1 : 0.55,
        }}
      >
        <button
          type="button"
          title="Drag to reorder"
          disabled={locked}
          {...sortable.attributes}
          {...sortable.listeners}
          style={{
            border: 0,
            background: "transparent",
            color: "inherit",
            padding: 2,
            cursor: locked ? "not-allowed" : "grab",
          }}
        >
          <Move size={12} />
        </button>

        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-label="Expand element"
          style={{
            border: 0,
            background: "transparent",
            padding: 2,
            color: "inherit",
          }}
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDown size={13} />
            ) : (
              <ChevronRight size={13} />
            )
          ) : (
            <span style={{ display: "inline-block", width: 13 }} />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelect(node.id)}
          onDoubleClick={() => onRename(node)}
          title="Select or double-click to rename"
          style={{
            flex: 1,
            minWidth: 0,
            border: 0,
            background: "transparent",
            color: "inherit",
            textAlign: "left",
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 12,
          }}
        >
          <Layers size={12} />
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {node.label}
          </span>
        </button>

        <button
          type="button"
          title={node.enabled ? "Hide element" : "Show element"}
          onClick={() => onToggleEnabled(node.id)}
          style={{
            border: 0,
            background: "transparent",
            color: "inherit",
            padding: 2,
            cursor: "pointer",
          }}
        >
          {node.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
        </button>

        <button
          type="button"
          title={locked ? "Unlock" : "Lock"}
          onClick={() => onToggleLocked(node.id)}
          style={{
            border: 0,
            background: "transparent",
            color: "inherit",
            padding: 2,
            cursor: "pointer",
          }}
        >
          {locked ? <Lock size={12} /> : <Unlock size={12} />}
        </button>

        <button
          type="button"
          title="Duplicate"
          onClick={() => onDuplicate(node)}
          style={{
            border: 0,
            background: "transparent",
            color: "inherit",
            padding: 2,
            cursor: "pointer",
          }}
        >
          <Copy size={12} />
        </button>

        <button
          type="button"
          title="Delete"
          onClick={() => onDelete(node.id)}
          style={{
            border: 0,
            background: "transparent",
            color: "inherit",
            padding: 2,
            cursor: "pointer",
          }}
        >
          <Trash2 size={12} />
        </button>
      </div>

      {expanded && node.children && node.children.length > 0 && (
        <SortableContext
          items={node.children.map((child) => `navigator:${child.id}`)}
          strategy={verticalListSortingStrategy}
        >
          {node.children.map((child) => (
            <NavigatorNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onToggleEnabled={onToggleEnabled}
              onToggleLocked={onToggleLocked}
              onRename={onRename}
            />
          ))}
        </SortableContext>
      )}
    </div>
  );
}
/* eslint-enable react-hooks/refs */

export default function UniversalBuilder({ target }: Props) {
  const documentKey = createDocumentKey(target.kind, target);

  const [layout, setLayout] = useState<BuilderLayout>(() =>
    createDefaultLayout(target.kind),
  );

  const [title, setTitle] = useState(
    target.title || `${KIND_LABELS[target.kind]} Builder`,
  );
  const [builderPages, setBuilderPages] = useState<BuilderPageOption[]>([]);

  useEffect(() => {
    if (target.kind !== "page") return;
    let cancelled = false;
    const loadBuilderPages = async () => {
      try {
        const response = await fetch("/api/admin/pages", { cache: "no-store", credentials: "same-origin" });
        const result = (await response.json()) as { success?: boolean; pages?: BuilderPageOption[] };
        if (!response.ok || !result.success || !Array.isArray(result.pages)) {
          throw new Error("Unable to load pages for the Builder switcher.");
        }
        if (!cancelled) setBuilderPages(result.pages);
      } catch (error) {
        if (!cancelled) console.error("Builder page switcher load failed:", error);
      }
    };
    void loadBuilderPages();
    return () => { cancelled = true; };
  }, [target.kind]);

  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">(
    "DRAFT",
  );
  const [publicViewTarget, setPublicViewTarget] =
    useState<PublicViewTarget | null>(null);
  const publicViewKey = `${target.kind}:${target.id || ""}:${target.postTypeSlug || ""}`;
  const isPublicContentTarget = ["page", "post", "custom"].includes(target.kind);
  const currentPublicViewTarget =
    publicViewTarget?.key === publicViewKey ? publicViewTarget : null;
  const globalPreviewPath = isPublicContentTarget
    ? currentPublicViewTarget?.path || ""
    : "/";
  const globalPreviewKey = `${publicViewKey}:${globalPreviewPath}`;
  const [globalTemplatePreviews, setGlobalTemplatePreviews] =
    useState<GlobalTemplatePreviews | null>(null);
  const currentGlobalTemplatePreviews =
    globalTemplatePreviews?.key === globalPreviewKey
      ? globalTemplatePreviews
      : null;

  const [settings, setSettings] = useState<Record<string, unknown>>(() =>
    createDefaultSettings(target.kind),
  );

  const [globalStyles, setGlobalStyles] = useState<BuilderGlobalStyles>(
    DEFAULT_GLOBAL_STYLES,
  );

  const [conditions, setConditions] = useState<Record<string, unknown>>(
    createDefaultConditions(),
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<NodeContextMenu>(null);
  const [layoutPickerContext, setLayoutPickerContext] = useState<LayoutPickerContext>(null);
  const [nodeClipboard, setNodeClipboard] = useState<BuilderNode | null>(null);

  const [device, setDevice] = useState<BuilderDevice>("desktop");
  const [previewMode, setPreviewMode] = useState(false);
  const canvasScrollRef = useRef<HTMLDivElement | null>(null);
  // CONNECT_BUILDER_CANVAS_SIZE_INCREASE_V1
  const [canvasFitScale, setCanvasFitScale] = useState(1);
  const [canvasZoomMode, setCanvasZoomMode] = useState<"fit" | "manual">("fit");
  const canvasBaseWidth = device === "tablet" ? 768 : device === "mobile" ? 390 : 1440;



  const [activePanel, setActivePanel] = useState<
    "widgets" | "navigator" | "settings"
  >("widgets");

  const [elementTab, setElementTab] = useState<"widgets" | "globals" | "yoast">(
    "widgets",
  );

  const [inspectorTab, setInspectorTab] = useState<
    "content" | "layout" | "style" | "advanced"
  >("content");
  const [styleGroupStates, setStyleGroupStates] = useState<
    Record<string, "normal" | "hover">
  >({});
  const [specialStyleStates, setSpecialStyleStates] = useState<
    Record<string, "normal" | "hover" | "active">
  >({});
  const [imageBoxTextTarget, setImageBoxTextTarget] = useState<
    "title" | "description"
  >("title");
  const [menuItemScope, setMenuItemScope] = useState<"main" | "submenu">("main");

  const [loadedDocumentKey, setLoadedDocumentKey] = useState<string | null>(null);
  const loading = loadedDocumentKey !== documentKey;

  // Re-measure the canvas after the editor's flex layout has settled.
  // A refresh can briefly expose a zero/narrow measurement; never convert that
  // transient width into a tiny 10% canvas scale.
  useEffect(() => {
    const scrollElement = canvasScrollRef.current;
    if (!scrollElement) return;

    let disposed = false;
    let frameId = 0;

    const measureCanvas = () => {
      if (disposed || canvasZoomMode === "manual") return;
      const computed = window.getComputedStyle(scrollElement);
      const horizontalPadding =
        (Number.parseFloat(computed.paddingLeft) || 0) +
        (Number.parseFloat(computed.paddingRight) || 0);
      const parentWidth = scrollElement.parentElement?.getBoundingClientRect().width || 0;
      const measuredWidth = Math.max(
        scrollElement.clientWidth || 0,
        scrollElement.getBoundingClientRect().width || 0,
        parentWidth,
      );
      const availableWidth = measuredWidth - horizontalPadding;

      // Ignore pre-layout/hidden-panel measurements and wait for ResizeObserver
      // or the next window resize instead of shrinking the canvas to 10%.
      if (!Number.isFinite(availableWidth) || availableWidth < 240) return;

      // Show the design 25% larger than strict fit while keeping it scrollable.
      const nextScale = Math.max(0.25, Math.min(1, availableWidth / canvasBaseWidth));
      setCanvasFitScale((current) =>
        Math.abs(current - nextScale) < 0.005 ? current : nextScale,
      );
    };

    const scheduleMeasure = () => {
      if (disposed) return;
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(measureCanvas);
    };

    scheduleMeasure();
    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(scheduleMeasure)
      : null;
    observer?.observe(scrollElement);
    if (scrollElement.parentElement) observer?.observe(scrollElement.parentElement);
    window.addEventListener("resize", scheduleMeasure);

    return () => {
      disposed = true;
      if (frameId) window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [canvasBaseWidth, canvasZoomMode, loading, previewMode]);
  const documentLoadRequestId = useRef(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [widgetSearch, setWidgetSearch] = useState("");

  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [imageUploadOpen, setImageUploadOpen] = useState(false);
  const [iconPickerTarget, setIconPickerTarget] = useState<IconPickerTarget>(null);
  const [linkSuggestions, setLinkSuggestions] = useState<LinkSuggestion[]>([]);
  const [linkSuggestionsLoaded, setLinkSuggestionsLoaded] = useState(false);
  const linkSuggestionsRequest = useRef<Promise<void> | null>(null);

  const [mediaTarget, setMediaTarget] = useState<MediaTarget>("widget");
  const [mediaItemIndex, setMediaItemIndex] = useState<number | null>(null);
  const [mediaButtonIndex, setMediaButtonIndex] = useState<number | null>(null);

  const [mediaLoading, setMediaLoading] = useState(false);

  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);

  const [mediaSearch, setMediaSearch] = useState("");

  const [builderMenus, setBuilderMenus] = useState<BuilderMenu[]>([]);
  const [builderForms, setBuilderForms] = useState<BuilderFormOption[]>([]);
  const [builderFormsLoaded, setBuilderFormsLoaded] = useState(false);
  const [builderFormsError, setBuilderFormsError] = useState("");
  const [builderFormsRefreshKey, setBuilderFormsRefreshKey] = useState(0);
  const [builderFormPreview, setBuilderFormPreview] = useState<{
    formId: string;
    draft: BuilderFormPreviewDraft;
  } | null>(null);

  const menuRequestId = useRef(0);

  const [revisionOpen, setRevisionOpen] = useState(false);

  const [revisionLoading, setRevisionLoading] = useState(false);

  const [revisions, setRevisions] = useState<RevisionItem[]>([]);

  const [importing, setImporting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  );

  useEffect(() => {
    if (!contextMenu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setContextMenu(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [contextMenu]);

  const selectedNode = useMemo(() => {
    const rawNode = findNode(layout.root, selectedId);
    if (!rawNode) return undefined;
    return {
      ...rawNode,
      props: resolveBuilderProps(rawNode.props, device),
      styles: resolveBuilderStyles(rawNode.styles, device),
    };
  }, [layout.root, selectedId, device]);

  useEffect(() => {
    if (selectedNode?.type !== "form") return;

    let active = true;
    async function loadPublishedForms() {
      setBuilderFormsError("");

      try {
        const response = await fetch("/api/admin/forms", {
          cache: "no-store",
        });
        const result = await response.json() as {
          success?: boolean;
          message?: string;
          forms?: unknown;
        };

        if (!response.ok || !result.success || !Array.isArray(result.forms)) {
          throw new Error(result.message || "Unable to load published forms.");
        }

        const forms = result.forms.flatMap((entry): BuilderFormOption[] => {
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            return [];
          }

          const form = entry as Record<string, unknown>;
          if (
            typeof form.id !== "string" ||
            typeof form.title !== "string" ||
            typeof form.slug !== "string" ||
            form.status === "ARCHIVED" ||
            (form.deletedAt !== null && form.deletedAt !== undefined)
          ) {
            return [];
          }

          return [{
            id: form.id,
            title: form.title,
            slug: form.slug,
            status: typeof form.status === "string" ? form.status : "DRAFT",
          }];
        });

        if (active) setBuilderForms(forms);
      } catch (loadError) {
        if (active) {
          setBuilderFormsError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load published forms.",
          );
        }
      } finally {
        if (active) setBuilderFormsLoaded(true);
      }
    }

    void loadPublishedForms();
    return () => {
      active = false;
    };
  }, [selectedNode?.type, builderFormsRefreshKey]);

  const updateBuilderFormPreview = useCallback((formId: string, draft: BuilderFormPreviewDraft) => {
    setBuilderFormPreview({ formId, draft });
  }, []);

  const isLayoutNode = Boolean(
    selectedNode && LAYOUT_TYPES.has(selectedNode.type),
  );

  const commitRoot = useCallback(
    (nextRoot: BuilderNode[]) => {
      setLayout({
        version: 1,
        root: nextRoot,
      });

      setHistory((current) => {
        const base = current.slice(0, historyIndex + 1);

        return [
          ...base,
          {
            root: structuredClone(nextRoot),
          },
        ];
      });

      setHistoryIndex((index) => index + 1);
    },
    [historyIndex],
  );

  const resizeContainerPair = useCallback(
    (
      parentId: string,
      firstId: string,
      secondId: string,
      firstPercent: number,
      secondPercent: number,
    ) => {
      const parent = findNode(layout.root, parentId);
      const parentChildren = parent?.children || [];
      if (
        !parent ||
        !parentChildren.some((child) => child.id === firstId && child.type === "container") ||
        !parentChildren.some((child) => child.id === secondId && child.type === "container")
      ) return;

      const updateWidth = (child: BuilderNode, percentage: number): BuilderNode => {
        const width = `${Number(Math.max(1, Math.min(99, percentage)).toFixed(3))}%`;
        const nextStyles = { ...child.styles };
        const setForDevice = (key: "width" | "flexBasis" | "flexGrow" | "flexShrink", value: string) => {
          const currentValue = nextStyles[key];
          const current = currentValue && typeof currentValue === "object" && !Array.isArray(currentValue)
            ? { ...currentValue }
            : currentValue !== undefined && currentValue !== null
              ? { desktop: currentValue }
              : {};
          (nextStyles as unknown as Record<string, unknown>)[key] = { ...current, [device]: value };
        };
        setForDevice("width", width);
        setForDevice("flexBasis", width);
        setForDevice("flexGrow", "0");
        setForDevice("flexShrink", "1");

        const currentMode = child.advanced?.widthMode;
        const responsiveMode = typeof currentMode === "string"
          ? { desktop: currentMode }
          : currentMode && typeof currentMode === "object"
            ? { ...currentMode }
            : {};
        return {
          ...child,
          styles: nextStyles,
          advanced: {
            ...(child.advanced || {}),
            widthMode: {
              ...responsiveMode,
              [device]: "custom",
            } as NonNullable<BuilderNode["advanced"]>["widthMode"],
          },
        };
      };

      const nextRoot = updateTree(layout.root, parentId, (parentNode) => ({
        ...parentNode,
        children: (parentNode.children || []).map((child) => {
          if (child.id === firstId && child.type === "container") return updateWidth(child, firstPercent);
          if (child.id === secondId && child.type === "container") return updateWidth(child, secondPercent);
          return child;
        }),
      }));
      commitRoot(nextRoot);
    },
    [commitRoot, device, layout.root],
  );

  const undo = () => {
    if (historyIndex <= 0) return;

    const nextIndex = historyIndex - 1;

    setHistoryIndex(nextIndex);

    setLayout({
      version: 1,
      root: structuredClone(history[nextIndex].root),
    });
  };

  const redo = () => {
    if (historyIndex >= history.length - 1) {
      return;
    }

    const nextIndex = historyIndex + 1;

    setHistoryIndex(nextIndex);

    setLayout({
      version: 1,
      root: structuredClone(history[nextIndex].root),
    });
  };

  const loadDocument = useCallback(async () => {
    const requestId = ++documentLoadRequestId.current;

    try {
      const siteStylesRequest = fetch("/api/admin/builder/global-styles", { cache: "no-store" })
        .then(async (siteResponse) => {
          if (!siteResponse.ok) return null;
          const siteResult = await siteResponse.json();
          return siteResult?.success && siteResult.globalStyles
            ? siteResult.globalStyles as BuilderGlobalStyles
            : null;
        })
        .catch(() => null);

      const [response, siteGlobalStyles] = await Promise.all([
        fetch(
          `/api/admin/builder/documents?documentKey=${encodeURIComponent(documentKey)}`,
          { cache: "no-store" },
        ),
        siteStylesRequest,
      ]);

      if (requestId !== documentLoadRequestId.current) return;

      setError("");
      const result = (await response.json()) as DocumentResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load builder.");
      }

      if (result.document) {
        const doc = result.document;

        const root =
          doc.layout?.version === 1 && Array.isArray(doc.layout.root)
            ? doc.layout.root
            : createDefaultLayout(target.kind).root;

        setLayout({
          version: 1,
          root,
        });

        setHistory([
          {
            root: structuredClone(root),
          },
        ]);

        setHistoryIndex(0);
        setTitle(doc.title);
        setStatus(doc.status);

        setSettings(doc.settings || createDefaultSettings(target.kind));

        setGlobalStyles(mergeSiteGlobalStyles(siteGlobalStyles, doc.globalStyles));

        setConditions(
          (doc.conditions || createDefaultConditions()) as Record<
            string,
            unknown
          >,
        );
      } else {
        const root = createDefaultLayout(target.kind).root;

        setLayout({
          version: 1,
          root,
        });

        setHistory([
          {
            root: structuredClone(root),
          },
        ]);

        setHistoryIndex(0);
        setStatus("DRAFT");
        setSettings(createDefaultSettings(target.kind));
        setGlobalStyles(mergeSiteGlobalStyles(siteGlobalStyles, null));
        setConditions(createDefaultConditions());
      }

      setSelectedId(null);
    } catch (err) {
      if (requestId === documentLoadRequestId.current) {
        setError(
          err instanceof Error ? err.message : "Unable to load builder document.",
        );
      }
    } finally {
      if (requestId === documentLoadRequestId.current) {
        setLoadedDocumentKey(documentKey);
      }
    }
  }, [documentKey, documentLoadRequestId, target.kind]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- State updates happen after the async document requests complete.
    void loadDocument();
    return () => {
      documentLoadRequestId.current += 1;
    };
  }, [loadDocument]);

  useEffect(() => {
    if (
      !target.id ||
      (target.kind === "custom" && !target.postTypeSlug) ||
      (target.kind !== "page" &&
        target.kind !== "post" &&
        target.kind !== "custom")
    ) {
      return;
    }

    let cancelled = false;
    const key = `${target.kind}:${target.id}:${target.postTypeSlug || ""}`;
    const endpoint =
      target.kind === "page"
        ? "/api/admin/pages"
        : target.kind === "custom" && target.postTypeSlug
          ? `/api/admin/posts?type=${encodeURIComponent(target.postTypeSlug)}`
          : "/api/admin/posts";

    const loadPublicViewTarget = async () => {
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          pages?: unknown;
          posts?: unknown;
        };
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load public URL.");
        }

        const records = target.kind === "page" ? result.pages : result.posts;
        if (!Array.isArray(records)) {
          throw new Error("The public URL response is invalid.");
        }
        const record = records.find(
          (item) =>
            item &&
            typeof item === "object" &&
            "id" in item &&
            item.id === target.id,
        );
        const path =
          record &&
          typeof record === "object" &&
          "permalink" in record &&
          typeof record.permalink === "string" &&
          record.permalink.startsWith("/") &&
          !record.permalink.startsWith("//") &&
          !record.permalink.includes("\\")
            ? record.permalink
            : "";
        const contentStatus =
          record &&
          typeof record === "object" &&
          "status" in record &&
          typeof record.status === "string"
            ? record.status
            : "";

        if (!cancelled) {
          setPublicViewTarget({ key, path, status: contentStatus });
        }
      } catch (publicUrlError) {
        console.error("Unable to resolve Builder public URL:", publicUrlError);
        if (!cancelled) setPublicViewTarget({ key, path: "", status: "" });
      }
    };

    void loadPublicViewTarget();
    return () => {
      cancelled = true;
    };
  }, [target.id, target.kind, target.postTypeSlug]);

  useEffect(() => {
    if (target.kind === "header" || target.kind === "footer") {
      return;
    }

    if (isPublicContentTarget && !globalPreviewPath) return;

    let cancelled = false;

    const loadGlobalTemplates = async () => {
      try {
        const response = await fetch(
          `/api/admin/builder/preview-shell?path=${encodeURIComponent(globalPreviewPath)}`,
          { cache: "no-store" },
        );
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          header?: GlobalTemplatePreview | null;
          footer?: GlobalTemplatePreview | null;
        };
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load published Header/Footer.");
        }

        if (!cancelled) {
          setGlobalTemplatePreviews({
            key: globalPreviewKey,
            header: result.header || null,
            footer: result.footer || null,
          });
        }
      } catch (templateError) {
        console.error("Unable to load global Header/Footer preview:", templateError);
        if (!cancelled) {
          setGlobalTemplatePreviews({
            key: globalPreviewKey,
            header: null,
            footer: null,
            error: templateError instanceof Error
              ? templateError.message
              : "Unable to load published Header/Footer.",
          });
        }
      }
    };

    void loadGlobalTemplates();

    return () => {
      cancelled = true;
    };
  }, [target.kind, isPublicContentTarget, globalPreviewPath, globalPreviewKey]);

  useEffect(() => {
    let active = true;

    async function loadMenus() {
      try {
        const response = await fetch("/api/admin/menus", {
          cache: "no-store",
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load navigation menus.");
        }
        if (active) setBuilderMenus(normalizeBuilderMenus(result.menus));
      } catch (menuError) {
        if (active) {
          setError(
            menuError instanceof Error
              ? menuError.message
              : "Unable to load navigation menus."
          );
        }
      }
    }

    void loadMenus();
    return () => {
      active = false;
    };
  }, []);

  const createWidget = (type: string): BuilderNode | null => {
    const definition = BUILDER_WIDGETS.find((item) => item.type === type);

    if (!definition) return null;

    return createDefaultNode(
      definition.type,
      definition.label,
      makeId(definition.type),
      structuredClone(definition.defaultProps),
      [],
    );
  };

  const addWidget = (type: string, parentId: string | null = null) => {
    const node = createWidget(type);
    if (!node) return;

    let targetParentId = parentId;
    let insertAfterId: string | null = null;

    // When Elements is clicked, target the exact box last selected on Canvas.
    // Layout nodes receive children; selected widgets receive a sibling after them.
    if (parentId === null && selectedId) {
      const selectedNode = findNode(layout.root, selectedId);
      if (selectedNode) {
        if (LAYOUT_TYPES.has(selectedNode.type)) {
          targetParentId = selectedNode.id;
        } else {
          const selectedParentId = findParent(layout.root, selectedNode.id);
          if (selectedParentId !== undefined) {
            targetParentId = selectedParentId;
            insertAfterId = selectedNode.id;
          }
        }
      }
    }

    // A Section is always a root-level structure; never nest it inside another box.
    if (node.type === "section" && targetParentId !== null) return;
    if (targetParentId !== null) {
      const targetParent = findNode(layout.root, targetParentId);
      if (!targetParent || !LAYOUT_TYPES.has(targetParent.type)) return;
    }

    const nextRoot = insertAfterId
      ? insertAfterNode(layout.root, targetParentId, insertAfterId, node)
      : insertTree(layout.root, targetParentId, node);
    commitRoot(nextRoot);

    setSelectedId(node.id);
    setActivePanel("settings");
    setInspectorTab(LAYOUT_TYPES.has(node.type) ? "layout" : "content");
  };

  const addSection = (insertIndex?: number) => {
    setContextMenu(null);
    setLayoutPickerContext({
      parentId: null,
      rootSection: true,
      ...(typeof insertIndex === "number" ? { insertIndex } : {}),
    });
  };

  const openNestedLayoutPicker = (parentId: string) => {
    setContextMenu(null);
    setLayoutPickerContext({ parentId, rootSection: false });
  };

  const createStructuredContainer = (
    selection: BuilderStructureSelection,
    label = "Container",
  ): BuilderNode => {
    const createCell = (index: number, flexGrow?: number) => {
      const cell = createDefaultNode(
        "container",
        selection.mode === "grid" ? `Grid Cell ${index + 1}` : `Column ${index + 1}`,
        makeId("container"),
        { contentWidth: "100%", htmlTag: "div", layoutCell: true },
        [],
      );

      const nextStyles: BuilderStyle = {
        ...cell.styles,
        minHeight: { desktop: "90px" },
        gap: { desktop: "0px" },
        rowGap: { desktop: "0px" },
        columnGap: { desktop: "0px" },
      };

      if (flexGrow !== undefined) {
        delete nextStyles.width;
        nextStyles.flexGrow = { desktop: String(flexGrow) };
        nextStyles.flexShrink = { desktop: "1" };
        nextStyles.flexBasis = { desktop: "0%" };
      }

      cell.styles = nextStyles;
      return cell;
    };

    const container = createDefaultNode(
      "container",
      label,
      makeId("container"),
      { contentWidth: "100%", htmlTag: "div" },
      [],
    );

    if (selection.mode === "grid") {
      const rows = Math.max(1, Math.min(12, Math.floor(selection.rows)));
      const columns = Math.max(1, Math.min(12, Math.floor(selection.columns)));
      const cells = Array.from({ length: rows * columns }, (_, index) => createCell(index));

      container.children = cells;
      container.styles = {
        ...container.styles,
        display: { desktop: "grid" },
        direction: { desktop: "row" },
        gridTemplateColumns: { desktop: `repeat(${columns}, minmax(0, 1fr))` },
        gridTemplateRows: { desktop: `repeat(${rows}, minmax(100px, auto))` },
        gridAutoFlow: { desktop: "row" },
        gap: { desktop: "0px" },
        rowGap: { desktop: "0px" },
        columnGap: { desktop: "0px" },
      };
      return container;
    }

    const rows = selection.rows.length ? selection.rows : [[1]];
    if (rows.length === 1) {
      container.children = rows[0].map((weight, index) => createCell(index, weight));
      container.styles = {
        ...container.styles,
        display: { desktop: "flex" },
        direction: { desktop: "row" },
        flexWrap: { desktop: "nowrap" },
        gap: { desktop: "0px" },
        rowGap: { desktop: "0px" },
        columnGap: { desktop: "0px" },
      };
      return container;
    }

    container.children = rows.map((weights, rowIndex) => {
      const row = createDefaultNode(
        "row",
        `Row ${rowIndex + 1}`,
        makeId("row"),
        { htmlTag: "div", layoutRow: true },
        weights.map((weight, columnIndex) => createCell(columnIndex, weight)),
      );
      row.styles = {
        ...row.styles,
        display: { desktop: "flex" },
        direction: { desktop: "row" },
        flexWrap: { desktop: "nowrap" },
        gap: { desktop: "0px" },
        rowGap: { desktop: "0px" },
        columnGap: { desktop: "0px" },
      };
      return row;
    });
    container.styles = {
      ...container.styles,
      display: { desktop: "flex" },
      direction: { desktop: "column" },
      flexWrap: { desktop: "nowrap" },
      gap: { desktop: "0px" },
      rowGap: { desktop: "0px" },
      columnGap: { desktop: "0px" },
    };
    return container;
  };

  const createLayoutFromPicker = (selection: BuilderStructureSelection) => {
    if (!layoutPickerContext) return;

    const container = createStructuredContainer(selection);

    if (layoutPickerContext.rootSection) {
      const section = createDefaultNode(
        "section",
        "Section",
        makeId("section"),
        { contentWidth: "boxed", containerWidth: "1200px", htmlTag: "section" },
        [container],
      );
      section.styles = {
        ...section.styles,
        gap: { desktop: "0px" },
        rowGap: { desktop: "0px" },
        columnGap: { desktop: "0px" },
      };
      const nextRoot = [...layout.root];
      const requestedIndex = layoutPickerContext.insertIndex;
      const safeInsertIndex = typeof requestedIndex === "number"
        ? Math.max(0, Math.min(nextRoot.length, requestedIndex))
        : nextRoot.length;
      nextRoot.splice(safeInsertIndex, 0, section);
      commitRoot(nextRoot);
      setSelectedId(section.id);
    } else {
      const parentId = layoutPickerContext.parentId;
      const parent = parentId ? findNode(layout.root, parentId) : null;
      if (!parent || !LAYOUT_TYPES.has(parent.type)) {
        setError("Select a Section or Container before adding a nested structure.");
        setLayoutPickerContext(null);
        return;
      }
      commitRoot(insertTree(layout.root, parent.id, container));
      setSelectedId(container.id);
    }

    setLayoutPickerContext(null);
    setActivePanel("settings");
    setInspectorTab("layout");
  };

  const deleteNode = (id: string) => {
    const result = removeTree(layout.root, id);

    if (!result.removed) return;

    const deletedIds = getAllNodeIds([result.removed]);

    commitRoot(result.nodes);

    if (selectedId && deletedIds.includes(selectedId)) {
      setSelectedId(null);
    }
  };

  const duplicateNode = (node: BuilderNode) => {
    const duplicate = cloneNode(node);

    duplicate.label = `${node.label} Copy`;

    const parentId = findParent(layout.root, node.id);

    if (parentId === undefined) return;

    const siblings =
      parentId === null
        ? layout.root
        : findNode(layout.root, parentId)?.children || [];

    const index = siblings.findIndex((item) => item.id === node.id);

    if (index === -1) return;

    const next = [...siblings];

    next.splice(index + 1, 0, duplicate);

    const nextRoot =
      parentId === null
        ? next
        : updateTree(layout.root, parentId, (parent) => ({
            ...parent,
            children: next,
          }));

    commitRoot(nextRoot);
    setSelectedId(duplicate.id);
    setActivePanel("settings");
  };

  const openNodeContextMenu = (id: string, x: number, y: number) => {
    const node = findNode(layout.root, id);
    if (!node) return;

    setSelectedId(id);
    setActivePanel("settings");
    setInspectorTab(LAYOUT_TYPES.has(node.type) ? "layout" : "content");
    setContextMenu({
      nodeId: id,
      left: Math.max(8, Math.min(x, window.innerWidth - 232)),
      top: Math.max(8, Math.min(y, window.innerHeight - 328)),
    });
  };

  const copyNodeToClipboard = (id: string) => {
    const node = findNode(layout.root, id);
    if (node) setNodeClipboard(structuredClone(node));
    setContextMenu(null);
  };

  const pasteNode = () => {
    if (!nodeClipboard) return;

    const parentId = selectedId ? findParent(layout.root, selectedId) : null;
    if (parentId === undefined) return;

    const siblings =
      parentId === null
        ? layout.root
        : findNode(layout.root, parentId)?.children || [];
    const selectedIndex = selectedId
      ? siblings.findIndex((node) => node.id === selectedId)
      : siblings.length - 1;
    if (selectedId && selectedIndex === -1) return;

    const pasted = cloneNode(nodeClipboard);
    pasted.label = `${nodeClipboard.label} Copy`;
    const nextSiblings = [...siblings];
    nextSiblings.splice(selectedIndex + 1, 0, pasted);

    const nextRoot =
      parentId === null
        ? nextSiblings
        : updateTree(layout.root, parentId, (parent) => ({
            ...parent,
            children: nextSiblings,
          }));

    commitRoot(nextRoot);
    setSelectedId(pasted.id);
    setActivePanel("settings");
    setContextMenu(null);
  };

  const pasteNodeStyle = () => {
    if (!selectedId || !nodeClipboard) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        styles: structuredClone(nodeClipboard.styles),
      })),
    );
    setContextMenu(null);
  };

  const resetNodeStyle = (id: string) => {
    const node = findNode(layout.root, id);
    const defaults = node ? createWidget(node.type) : null;
    if (!node || !defaults) return;

    commitRoot(
      updateTree(layout.root, id, (current) => ({
        ...current,
        styles: structuredClone(defaults.styles),
      })),
    );
    setContextMenu(null);
  };

  const renameNode = (node: BuilderNode) => {
    const nextLabel = window.prompt("Element name", node.label);

    if (nextLabel === null || !nextLabel.trim()) {
      return;
    }

    commitRoot(
      updateTree(layout.root, node.id, (current) => ({
        ...current,
        label: nextLabel.trim(),
      })),
    );
  };

  const toggleNodeEnabled = (id: string) => {
    commitRoot(
      updateTree(layout.root, id, (node) => ({
        ...node,
        enabled: !node.enabled,
      })),
    );
  };

  const toggleNodeLocked = (id: string) => {
    commitRoot(
      updateTree(layout.root, id, (node) => {
        const locked = !(node.locked || node.advanced?.locked);

        return {
          ...node,
          locked,
          advanced: {
            ...(node.advanced || {}),
            locked,
          },
        };
      }),
    );
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const activeData = active.data.current;
    const overData = over.data.current;

    if (activeData?.kind === "widget") {
      const type = String(activeData.widgetType || "");

      const node = createWidget(type);

      if (!node) return;

      let parentId: string | null = null;
      let overId = "";

      if (overData?.kind === "container") {
        parentId = (overData.parentId as string | null) ?? null;
      } else if (overData?.kind === "node") {
        const targetId = String(overData.nodeId || over.id);

        const targetNode = findNode(layout.root, targetId);

        if (!targetNode) return;

        if (LAYOUT_TYPES.has(targetNode.type)) {
          parentId = targetNode.id;
        } else {
          parentId = findParent(layout.root, targetId) ?? null;
          overId = targetId;
        }
      } else {
        return;
      }

      const destinationParent = parentId ? findNode(layout.root, parentId) : null;
      if (parentId && (!destinationParent || !LAYOUT_TYPES.has(destinationParent.type))) return;
      if (node.type === "section" && parentId !== null) return;

      const nextRoot = overId
        ? insertBeforeNode(layout.root, parentId, overId, node)
        : insertTree(layout.root, parentId, node);

      commitRoot(nextRoot);
      setSelectedId(node.id);
      setActivePanel("settings");
      setInspectorTab(LAYOUT_TYPES.has(node.type) ? "layout" : "content");

      return;
    }

    if (activeData?.kind !== "node") return;

    const activeId = String(
      activeData.nodeId || String(active.id).replace("navigator:", ""),
    );

    const movingNode = findNode(layout.root, activeId);

    if (!movingNode || movingNode.locked || movingNode.advanced?.locked) {
      return;
    }

    let parentId: string | null = null;
    let overId = "";

    if (overData?.kind === "container") {
      parentId = (overData.parentId as string | null) ?? null;
    } else if (overData?.kind === "node") {
      const targetId = String(overData.nodeId || over.id);

      if (targetId === activeId) return;

      const targetNode = findNode(layout.root, targetId);

      if (!targetNode) return;

      const movingParentId = findParent(layout.root, activeId) ?? null;
      const targetParentId = findParent(layout.root, targetId) ?? null;
      if (targetNode.type === "section" && movingNode.type !== "section") {
        // Containers, Grids and widgets dropped on a Section become its children,
        // including when both nodes currently sit at the root level.
        parentId = targetNode.id;
      } else if (
        LAYOUT_TYPES.has(movingNode.type) &&
        movingParentId === targetParentId
      ) {
        // Same-parent layout drops remain sibling reorders.
        parentId = movingParentId;
        overId = targetId;
      } else if (LAYOUT_TYPES.has(targetNode.type)) {
        parentId = targetNode.id;
      } else {
        parentId = targetParentId;
        overId = targetId;
      }
    } else {
      return;
    }

    const descendants = getAllNodeIds([movingNode]);

    if (parentId && descendants.includes(parentId)) {
      return;
    }
    const destinationParent = parentId ? findNode(layout.root, parentId) : null;
    if (parentId && (!destinationParent || !LAYOUT_TYPES.has(destinationParent.type))) return;
    if (movingNode.type === "section" && parentId !== null) return;

    const nextRoot = moveNode(layout.root, activeId, overId, parentId);

    if (nextRoot !== layout.root) {
      commitRoot(nextRoot);
    }
  };

  const updateProps = (key: string, value: unknown) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        props: {
          ...node.props,
          [key]: value,
        },
      })),
    );
  };

  const updateResponsiveProp = (key: string, value: unknown) => {
    if (!selectedId) return;
    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        props: setBuilderPropForDevice(node.props, key, value, device),
      })),
    );
  };

  const updateResponsiveProps = (values: Record<string, unknown>) => {
    if (!selectedId) return;
    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        props: Object.entries(values).reduce(
          (currentProps, [key, value]) => setBuilderPropForDevice(currentProps, key, value, device),
          node.props,
        ),
      })),
    );
  };

  const updatePropsValues = (values: Record<string, unknown>) => {
    if (!selectedId) return;
    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        props: {
          ...node.props,
          ...values,
        },
      })),
    );
  };

  const clearProps = (...keys: string[]) => {
    if (!selectedId) return;
    const remove = new Set(keys);
    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        props: Object.fromEntries(
          Object.entries(node.props).filter(([key]) => !remove.has(key)),
        ),
      })),
    );
  };

  const updateLabel = (value: string) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        label: value,
      })),
    );
  };

  // ELEMENTOR SIBLING WIDTH DISTRIBUTION V3 START
  const updateResponsiveStyle = (key: keyof BuilderStyle, value: unknown) => {
    if (key !== "width" || !selectedId) {
      updateResponsiveStyles([[key, value]]);
      return;
    }

    const selectedLayoutNode = findNode(layout.root, selectedId);
    if (!selectedLayoutNode || !LAYOUT_TYPES.has(selectedLayoutNode.type)) {
      updateResponsiveStyles([[key, value]]);
      return;
    }

    const widthText = String(value ?? "").trim();
    const isAutoWidth = !widthText || widthText.toLowerCase() === "auto";
    const parentId = findParent(layout.root, selectedId);
    const parent = parentId ? findNode(layout.root, parentId) : null;
    const parentStyles = parent ? resolveBuilderStyles(parent.styles, device) : null;
    const parentDisplay = parentStyles
      ? String(getResponsiveValue(parentStyles.display, device) || (parent?.type === "grid" ? "grid" : "flex"))
      : "";
    const parentDirection = parentStyles
      ? String(
          getResponsiveValue(parentStyles.direction, device) ||
            (parent?.type === "row" ? "row" : "column"),
        )
      : "";

    const setStyleForDevice = (
      styles: BuilderStyle,
      styleKey: keyof BuilderStyle,
      nextValue: unknown,
    ): BuilderStyle => {
      const currentValue = styles[styleKey] as unknown;
      const isResponsiveObject =
        Boolean(currentValue) &&
        typeof currentValue === "object" &&
        !Array.isArray(currentValue) &&
        ("desktop" in (currentValue as Record<string, unknown>) ||
          "tablet" in (currentValue as Record<string, unknown>) ||
          "mobile" in (currentValue as Record<string, unknown>));
      const current = isResponsiveObject
        ? (currentValue as Record<string, unknown>)
        : currentValue !== undefined && currentValue !== null
          ? { desktop: currentValue }
          : {};

      return {
        ...styles,
        [styleKey]: { ...current, [device]: nextValue },
      } as BuilderStyle;
    };

    const setNodeWidthMode = (
      node: BuilderNode,
      mode: "custom" | "default",
    ): BuilderNode => {
      const currentMode = node.advanced?.widthMode;
      const responsiveMode =
        typeof currentMode === "string"
          ? { desktop: currentMode }
          : currentMode && typeof currentMode === "object"
            ? (currentMode as Record<string, unknown>)
            : {};
      return {
        ...node,
        advanced: {
          ...(node.advanced || {}),
          widthMode: {
            ...responsiveMode,
            [device]: mode,
          } as NonNullable<BuilderNode["advanced"]>["widthMode"],
        },
      };
    };

    // FLEX ROW: preserve every previously entered custom sibling width.
    // Only auto/default siblings receive flex-grow, so the remaining space is
    // shared equally. Example: 10% + four auto siblings = 10% + 22.5% each.
    if (
      parent &&
      parentDisplay === "flex" &&
      parentDirection.startsWith("row")
    ) {
      commitRoot(
        updateTree(layout.root, parent.id, (parentNode) => ({
          ...parentNode,
          children: (parentNode.children || []).map((child) => {
            if (!LAYOUT_TYPES.has(child.type)) return child;

            const isSelected = child.id === selectedId;
            const storedWidth = String(
              getResponsiveValue(child.styles.width, device) || "",
            ).trim();
            const storedBasis = String(
              getResponsiveValue(child.styles.flexBasis, device) || "",
            ).trim();
            const storedMode = getWidthMode(child.advanced?.widthMode, device);
            const isDefaultFullWidth = storedWidth === "100%" && storedMode === "default";
            const isStoredAuto = !storedWidth || storedWidth.toLowerCase() === "auto";
            const hasSavedCustomWidth = Boolean(
              !isStoredAuto && !isDefaultFullWidth ||
              storedMode === "custom" ||
              storedMode === "full" ||
              storedMode === "inline" ||
              (storedBasis && storedBasis !== "0%" && storedBasis !== "auto"),
            );

            const nextWidth = isSelected
              ? (isAutoWidth ? "auto" : widthText)
              : hasSavedCustomWidth
                ? (storedWidth || (storedMode === "full" ? "100%" : "fit-content"))
                : "auto";
            const nextBasis = isSelected
              ? (isAutoWidth ? "0%" : widthText)
              : hasSavedCustomWidth
                ? (storedBasis && storedBasis !== "0%" ? storedBasis : nextWidth)
                : "0%";
            const storedGrow = Number(
              getResponsiveValue(child.styles.flexGrow, device) || 0,
            );
            const nextGrow = isSelected
              ? (isAutoWidth ? "1" : "0")
              : hasSavedCustomWidth
                ? "0"
                : (storedGrow > 0 ? String(storedGrow) : "1");
            const nextMode = isSelected
              ? (isAutoWidth ? "default" : "custom")
              : hasSavedCustomWidth
                ? "custom"
                : "default";

            let nextStyles = child.styles;
            nextStyles = setStyleForDevice(nextStyles, "width", nextWidth);
            nextStyles = setStyleForDevice(nextStyles, "flexBasis", nextBasis);
            nextStyles = setStyleForDevice(nextStyles, "flexGrow", nextGrow);
            nextStyles = setStyleForDevice(nextStyles, "flexShrink", isSelected && !isAutoWidth ? "0" : hasSavedCustomWidth ? String(getResponsiveValue(child.styles.flexShrink, device) ?? "0") : "1");

            return setNodeWidthMode(
              { ...child, styles: nextStyles },
              nextMode,
            );
          }),
        })),
      );
      return;
    }
    // CSS GRID: persist a separate width for each column. Custom columns keep
    // their widths; untouched 1fr columns automatically divide the remainder.
    if (parent && parentDisplay === "grid") {
      const directLayoutChildren = (parent.children || []).filter((child) =>
        LAYOUT_TYPES.has(child.type),
      );
      const selectedIndex = directLayoutChildren.findIndex((child) => child.id === selectedId);
      if (selectedIndex >= 0 && directLayoutChildren.length > 0) {
        const currentTemplate = String(
          getResponsiveValue(parentStyles?.gridTemplateColumns, device) || "",
        ).trim();
        const repeatMatch = currentTemplate.match(/^repeat\(\s*(\d+)/i);
        const explicitTracks = currentTemplate.match(/minmax\(\s*0\s*,\s*[^)]+\)|[^\s]+/gi) || [];
        const inferredColumns = repeatMatch
          ? Number(repeatMatch[1])
          : explicitTracks.length > 0
            ? explicitTracks.length
            : directLayoutChildren.length;
        const gridColumns = Math.max(
          1,
          Math.min(12, inferredColumns || directLayoutChildren.length),
        );
        const selectedColumn = selectedIndex % gridColumns;
        const columnWidths: Array<string | null> = Array.from(
          { length: gridColumns },
          () => null,
        );

        for (let column = 0; column < gridColumns; column += 1) {
          const columnChild = directLayoutChildren.find(
            (_child, index) => index % gridColumns === column,
          );
          if (!columnChild) continue;

          const savedWidth = String(
            getResponsiveValue(columnChild.styles.width, device) || "",
          ).trim();
          const savedMode = getWidthMode(columnChild.advanced?.widthMode, device);
          const savedBasis = String(
            getResponsiveValue(columnChild.styles.flexBasis, device) || "",
          ).trim();
          const defaultFullWidth = savedWidth === "100%" && savedMode === "default";
          const savedAuto = !savedWidth || savedWidth.toLowerCase() === "auto";
          const isCustom = Boolean(
            !savedAuto && !defaultFullWidth ||
            savedMode === "custom" ||
            savedMode === "full" ||
            savedMode === "inline" ||
            (savedBasis && savedBasis !== "0%" && savedBasis !== "auto"),
          );
          if (isCustom) {
            columnWidths[column] = savedWidth || (savedMode === "full" ? "100%" : "fit-content");
          }
        }

        columnWidths[selectedColumn] = isAutoWidth ? null : widthText;
        const nextTemplate = columnWidths
          .map((columnWidth) =>
            columnWidth
              ? `minmax(0, ${columnWidth})`
              : "minmax(0, 1fr)",
          )
          .join(" ");

        commitRoot(
          updateTree(layout.root, parent.id, (parentNode) => {
            const nextParentStyles = setStyleForDevice(
              parentNode.styles,
              "gridTemplateColumns",
              nextTemplate,
            );
            let layoutIndex = -1;
            const nextChildren = (parentNode.children || []).map((child) => {
              if (!LAYOUT_TYPES.has(child.type)) return child;
              layoutIndex += 1;
              const column = layoutIndex % gridColumns;
              const savedColumnWidth = columnWidths[column] || "auto";
              const nextStyles = setStyleForDevice(
                child.styles,
                "width",
                savedColumnWidth,
              );
              return setNodeWidthMode(
                { ...child, styles: nextStyles },
                "default",
              );
            });
            return {
              ...parentNode,
              styles: nextParentStyles,
              children: nextChildren,
            };
          }),
        );
        return;
      }
    }
    // Standalone, Section, vertical Flex and other layout nodes keep their own
    // explicit width. Only the active device is changed.
    commitRoot(
      updateTree(layout.root, selectedId, (currentNode) => {
        const nextStyles = setStyleForDevice(
          currentNode.styles,
          "width",
          isAutoWidth ? "auto" : widthText,
        );
        return setNodeWidthMode(
          { ...currentNode, styles: nextStyles },
          isAutoWidth ? "default" : "custom",
        );
      }),
    );
  };

  const updateResponsiveStyles = (
    updates: Array<[keyof BuilderStyle, unknown]>,
  ) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const nextStyles = { ...node.styles };

        for (const [key, value] of updates) {
          const currentValue = node.styles[key];
          const isResponsiveObject =
            Boolean(currentValue) &&
            typeof currentValue === "object" &&
            !Array.isArray(currentValue) &&
            ("desktop" in (currentValue as Record<string, unknown>) ||
              "tablet" in (currentValue as Record<string, unknown>) ||
              "mobile" in (currentValue as Record<string, unknown>));
          const current = isResponsiveObject
            ? (currentValue as Record<string, unknown>)
            : currentValue !== undefined && currentValue !== null
              ? { desktop: currentValue }
              : {};

          (nextStyles as Record<string, unknown>)[key] = {
            ...current,
            [device]: value,
          };
        }

        return {
          ...node,
          styles: nextStyles,
        };
      }),
    );
  };

  const updateResponsiveAdvancedWidthMode = (
    value: "default" | "inline" | "full" | "custom",
  ) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const current = node.advanced?.widthMode;
        const responsiveMode =
          typeof current === "string" ? { desktop: current } : current || {};

        return {
          ...node,
          advanced: {
            ...(node.advanced || {}),
            widthMode: {
              ...responsiveMode,
              [device]: value,
            },
          },
        };
      }),
    );
  };

  const resetSelectedDeviceOverrides = () => {
    if (!selectedId || device === "desktop") return;
    const targetDevice = device;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const responsiveStyles = { ...(node.styles.responsive || {}) };
        delete responsiveStyles[targetDevice];
        const nextStyles = { ...node.styles };
        const mutableStyles = nextStyles as Record<string, unknown>;
        for (const [key, value] of Object.entries(node.styles)) {
          if (
            key === "responsive" ||
            !value ||
            typeof value !== "object" ||
            Array.isArray(value) ||
            !(targetDevice in value)
          ) {
            continue;
          }

          const valueByDevice = { ...(value as Record<string, unknown>) };
          delete valueByDevice[targetDevice];
          if (Object.keys(valueByDevice).length) {
            mutableStyles[key] = valueByDevice;
          } else {
            delete mutableStyles[key];
          }
        }

        const nextProps = { ...node.props };
        const storedResponsiveProps = node.props.__responsive;
        if (
          storedResponsiveProps &&
          typeof storedResponsiveProps === "object" &&
          !Array.isArray(storedResponsiveProps)
        ) {
          const responsiveProps = {
            ...(storedResponsiveProps as Record<string, unknown>),
          };
          delete responsiveProps[targetDevice];
          if (Object.keys(responsiveProps).length) {
            nextProps.__responsive = responsiveProps;
          } else {
            delete nextProps.__responsive;
          }
        }

        const advanced = { ...(node.advanced || {}) };
        const widthMode = advanced.widthMode;
        if (
          widthMode &&
          typeof widthMode === "object" &&
          !Array.isArray(widthMode)
        ) {
          const responsiveWidthMode = { ...widthMode };
          delete responsiveWidthMode[targetDevice];
          if (Object.keys(responsiveWidthMode).length) {
            advanced.widthMode = responsiveWidthMode;
          } else {
            delete advanced.widthMode;
          }
        }
        delete advanced[
          targetDevice === "tablet" ? "hideOnTablet" : "hideOnMobile"
        ];

        return {
          ...node,
          styles: {
            ...nextStyles,
            responsive:
              Object.keys(responsiveStyles).length ? responsiveStyles : undefined,
          },
          props: nextProps,
          advanced: Object.keys(advanced).length ? advanced : undefined,
        };
      }),
    );
  };

  const updateSimpleStyle = (key: keyof BuilderStyle, value: unknown) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        styles: setBuilderStyleForDevice(
          node.styles,
          key,
          value as BuilderStyle[typeof key],
          device,
        ),
      })),
    );
  };

  const updateInteractionStyle = (
    state: BuilderStyleInteractionState,
    key: keyof BuilderStyleInteraction,
    value: unknown,
  ) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const resolvedStyles = resolveBuilderStyles(node.styles, device);
        const interactionStates = resolvedStyles.interactionStates || {};
        const currentState = interactionStates[state] || {};
        const nextInteractionStates = {
          ...interactionStates,
          [state]: { ...currentState, [key]: value },
        };
        return {
          ...node,
          styles: setBuilderStyleForDevice(
            node.styles,
            "interactionStates",
            nextInteractionStates,
            device,
          ),
        };
      }),
    );
  };

  const updateSpacing = (
    key: "padding" | "margin" | "stylePadding" | "styleMargin",
    value: BuilderSpacing,
  ) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        styles: {
          ...node.styles,
          [key]: {
            ...((node.styles[key] &&
            typeof node.styles[key] === "object" &&
            ("desktop" in (node.styles[key] as Record<string, unknown>) ||
              "tablet" in (node.styles[key] as Record<string, unknown>) ||
              "mobile" in (node.styles[key] as Record<string, unknown>))
              ? node.styles[key]
              : node.styles[key] !== undefined
                ? { desktop: node.styles[key] }
                : {}) as Record<string, unknown>),
            [device]: value,
          },
        },
      })),
    );
  };

  const updateTypography = (
    key: keyof BuilderTypography,
    value: unknown,
    _responsive = false,
    state: "normal" | "hover" = "normal",
  ) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const resolvedStyles = resolveBuilderStyles(node.styles, device);
        if (isBuilderTextBoxType(node.type)) {
          const styleKey = getBuilderTextBoxStyleKey(node.type, imageBoxTextTarget);
          const textBoxStyle = resolvedStyles[styleKey] || {};
          const typographyKey = state === "normal" ? "typography" : "hoverTypography";
          const typography = textBoxStyle[typographyKey] || {};
          const currentTypographyValue = typography[key];
          const responsiveTypographyValue =
            currentTypographyValue &&
            typeof currentTypographyValue === "object" &&
            ("desktop" in (currentTypographyValue as Record<string, unknown>) ||
              "tablet" in (currentTypographyValue as Record<string, unknown>) ||
              "mobile" in (currentTypographyValue as Record<string, unknown>))
              ? (currentTypographyValue as Record<string, unknown>)
              : currentTypographyValue === undefined
                ? {}
                : { desktop: currentTypographyValue };
          const nextValue = _responsive
            ? { ...responsiveTypographyValue, [device]: value }
            : value;
          const nextTypography = { ...typography, [key]: nextValue } as BuilderTypography;
          return {
            ...node,
            styles: setBuilderStyleForDevice(
              node.styles,
              styleKey,
              { ...textBoxStyle, [typographyKey]: nextTypography },
              device,
            ),
          };
        }
        const typography =
          state === "normal"
            ? resolvedStyles.typography || {}
            : resolvedStyles.interactionStates?.[state]?.typography || {};
        const currentTypographyValue = typography[key];
        const responsiveTypographyValue =
          currentTypographyValue &&
          typeof currentTypographyValue === "object" &&
          ("desktop" in (currentTypographyValue as Record<string, unknown>) ||
            "tablet" in (currentTypographyValue as Record<string, unknown>) ||
            "mobile" in (currentTypographyValue as Record<string, unknown>))
            ? (currentTypographyValue as Record<string, unknown>)
            : currentTypographyValue === undefined
              ? {}
              : { desktop: currentTypographyValue };
        const nextValue =
          state !== "normal" && _responsive
            ? {
                ...responsiveTypographyValue,
                [device]: value,
              }
            : value;
        const nextTypography = { ...typography, [key]: nextValue } as BuilderTypography;
        if (state !== "normal") {
          const interactionStates = resolvedStyles.interactionStates || {};
          return {
            ...node,
            styles: setBuilderStyleForDevice(
              node.styles,
              "interactionStates",
              {
                ...interactionStates,
                [state]: {
                  ...(interactionStates[state] || {}),
                  typography: nextTypography,
                },
              },
              device,
            ),
          };
        }
        return {
          ...node,
          styles: setBuilderStyleForDevice(
            node.styles,
            "typography",
            nextTypography,
            device,
          ),
        };
      }),
    );
  };

  const replaceTypography = (
    nextTypography: BuilderTypography,
    state: "normal" | "hover" = "normal",
  ) => {
    if (!selectedId) return;
    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const resolvedStyles = resolveBuilderStyles(node.styles, device);
        if (isBuilderTextBoxType(node.type)) {
          const styleKey = getBuilderTextBoxStyleKey(node.type, imageBoxTextTarget);
          const textBoxStyle = resolvedStyles[styleKey] || {};
          const typographyKey = state === "normal" ? "typography" : "hoverTypography";
          return {
            ...node,
            styles: setBuilderStyleForDevice(
              node.styles,
              styleKey,
              { ...textBoxStyle, [typographyKey]: nextTypography },
              device,
            ),
          };
        }
        if (state === "normal") {
          return {
            ...node,
            styles: setBuilderStyleForDevice(node.styles, "typography", nextTypography, device),
          };
        }
        const interactionStates = resolvedStyles.interactionStates || {};
        return {
          ...node,
          styles: setBuilderStyleForDevice(
            node.styles,
            "interactionStates",
            {
              ...interactionStates,
              [state]: { ...(interactionStates[state] || {}), typography: nextTypography },
            },
            device,
          ),
        };
      }),
    );
  };

  const updateBackground = (
    key: keyof BuilderBackground,
    value: unknown,
    hover = false,
  ) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const styleKey = hover ? "backgroundHover" : "background";
        const current = resolveBuilderStyles(node.styles, device)[styleKey] || {};
        const nextBackground = { ...current, [key]: value };
        return {
          ...node,
          styles: setBuilderStyleForDevice(
            node.styles,
            styleKey,
            nextBackground,
            device,
          ),
        };
      }),
    );
  };

  const clearBackgroundMedia = (hover: boolean, ...keys: string[]) => {
    if (!selectedId) return;
    const remove = new Set(keys);
    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const key = hover ? "backgroundHover" : "background";
        const current = resolveBuilderStyles(node.styles, device)[key] || {};
        // Empty values deliberately override the Desktop asset only on the
        // currently selected device; omitting a key would inherit the image.
        const next = { ...current } as BuilderBackground;
        for (const property of remove) {
          (next as Record<string, unknown>)[property] = "";
        }
        return {
          ...node,
          styles: setBuilderStyleForDevice(
            node.styles,
            key,
            next,
            device,
          ),
        };
      }),
    );
  };

  const updateBorderPatch = (patch: Partial<BuilderBorder>, hover = false) => {
    if (!selectedId) return;
    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const styleKey = hover ? "borderHover" : "border";
        const current = resolveBuilderStyles(node.styles, device)[styleKey] || {};
        return {
          ...node,
          styles: setBuilderStyleForDevice(
            node.styles,
            styleKey,
            { ...current, ...patch },
            device,
          ),
        };
      }),
    );
  };

  const updateBorder = (key: keyof BuilderBorder, value: unknown, hover = false) => {
    updateBorderPatch({ [key]: value } as Partial<BuilderBorder>, hover);
  };

  const updateImageBoxImageBorderPatch = (patch: Partial<BuilderBorder>) => {
    if (!selectedId) return;
    const hover = styleGroupStates.imageBoxImageBorder === "hover";
    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        const resolvedStyles = resolveBuilderStyles(node.styles, device);
        const currentImageStyle = resolvedStyles.imageBoxImage || {};
        const borderKey = hover ? "hoverBorder" : "border";
        const currentBorder = currentImageStyle[borderKey] || {};
        return {
          ...node,
          styles: setBuilderStyleForDevice(
            node.styles,
            "imageBoxImage",
            { ...currentImageStyle, [borderKey]: { ...currentBorder, ...patch } },
            device,
          ),
        };
      }),
    );
  };

  const updateImageBoxImageBorder = (key: keyof BuilderBorder, value: unknown) => {
    updateImageBoxImageBorderPatch({ [key]: value } as Partial<BuilderBorder>);
  };

  const updateAdvanced = (key: string, value: unknown) => {
    if (!selectedId) return;

    commitRoot(
      updateTree(layout.root, selectedId, (node) => ({
        ...node,
        advanced: {
          ...(node.advanced || {}),
          [key]: value,
        },
      })),
    );
  };

  const openMediaLibrary = async (
    mediaType: MediaTarget = "widget",
    itemIndex: number | null = null,
    buttonIndex: number | null = null,
  ) => {
    setMediaTarget(mediaType);
    setMediaItemIndex(itemIndex);
    setMediaButtonIndex(buttonIndex);
    setMediaPickerOpen(true);
    setMediaLoading(true);
    setMediaSearch("");
    setError("");

    try {
      const response = await fetch("/api/admin/media?view=library", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Media Library load nahi hui.");
      }

      const items = Array.isArray(result.media)
        ? result.media
        : Array.isArray(result.items)
          ? result.items
          : [];

      const expectedMime = mediaType === "videoFile" ? "video/" : mediaType === "audioFile" ? "audio/" : "image/";
      setMediaItems(
        items.filter((item: MediaItem) => item.mimeType?.startsWith(expectedMime)),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Media Library load nahi hui.",
      );
    } finally {
      setMediaLoading(false);
    }
  };

  const openImageUpload = (
    mediaType: MediaTarget = "widget",
    itemIndex: number | null = null,
    buttonIndex: number | null = null,
  ) => {
    setMediaTarget(mediaType);
    setMediaItemIndex(itemIndex);
    setMediaButtonIndex(buttonIndex);
    setImageUploadOpen(true);
  };

  const chooseMedia = (item: MediaItem | MediaPickerItem) => {
    if (!selectedId) return;

    const mediaUrl = safeMediaUrl(item.filePath || item.url || "");

    if (!mediaUrl) {
      setError("Selected media URL available nahi hai.");
      return;
    }

    commitRoot(
      updateTree(layout.root, selectedId, (node) => {
        if (mediaTarget === "videoFile") {
          return {
            ...node,
            props: {
              ...node.props,
              source: "self-hosted",
              url: mediaUrl,
              mediaId: item.id,
            },
          };
        }

        if (mediaTarget === "audioFile") {
          return {
            ...node,
            props: {
              ...node.props,
              source: "self-hosted",
              url: mediaUrl,
              mediaId: item.id,
            },
          };
        }

        if (mediaTarget === "background") {
          const current = resolveBuilderStyles(node.styles, device).background || {};
          return {
            ...node,
            styles: setBuilderStyleForDevice(
              node.styles,
              "background",
              {
                ...current,
                type: "image",
                image: mediaUrl,
                imageId: item.id,
              },
              device,
            ),
          };
        }

        if (mediaTarget === "backgroundSlideshow") {
          const current = resolveBuilderStyles(node.styles, device).background || {};
          const slides = Array.isArray(current.slideshow)
            ? [...current.slideshow]
            : [];
          const index = mediaItemIndex ?? slides.length;
          slides[index] = {
            id: String(item.id),
            url: mediaUrl,
            alt: item.altText || item.originalName || "",
          };
          return {
            ...node,
            styles: setBuilderStyleForDevice(
              node.styles,
              "background",
              { ...current, type: "slideshow", slideshow: slides },
              device,
            ),
          };
        }

        if (mediaTarget === "hoverBackground") {
          const current = resolveBuilderStyles(node.styles, device).backgroundHover || {};
          return {
            ...node,
            styles: setBuilderStyleForDevice(
              node.styles,
              "backgroundHover",
              {
                ...current,
                type: "image",
                image: mediaUrl,
                imageId: item.id,
              },
              device,
            ),
          };
        }

        if (
          mediaTarget === "backgroundOverlay" ||
          mediaTarget === "hoverBackgroundOverlay"
        ) {
          const hover = mediaTarget === "hoverBackgroundOverlay";
          return {
            ...node,
            styles: {
              ...node.styles,
              ...(hover
                ? {
                    backgroundHover: {
                      ...(node.styles.backgroundHover || {}),
                      overlayImage: mediaUrl,
                      overlayImageId: item.id,
                    },
                  }
                : {
                    background: {
                      ...(node.styles.background || {}),
                      overlayImage: mediaUrl,
                      overlayImageId: item.id,
                    },
                  }),
            },
          };
        }

        if (mediaTarget === "widgetIcon") {
          return {
            ...node,
            props: {
              ...node.props,
              iconImage: mediaUrl,
              iconImageId: item.id,
            },
          };
        }

        if (mediaTarget === "menuMobileLogo") {
          return {
            ...node,
            props: {
              ...node.props,
              mobileLogo: mediaUrl,
              mobileLogoMediaId: item.id,
            },
          };
        }

        if (mediaTarget === "repeaterIcon" && mediaItemIndex !== null) {
          const key = node.type === "social-icons" ? "icons" : "items";
          const entries = Array.isArray(node.props[key]) ? [...(node.props[key] as unknown[])] : [];
          const current = entries[mediaItemIndex];
          const entry = current && typeof current === "object" ? (current as Record<string, unknown>) : {};
          entries[mediaItemIndex] = { ...entry, iconImage: mediaUrl, iconMediaId: item.id, iconName: "" };
          return { ...node, props: { ...node.props, [key]: entries } };
        }

        if (mediaTarget === "videoPoster") {
          return {
            ...node,
            props: {
              ...node.props,
              poster: mediaUrl,
              posterMediaId: item.id,
            },
          };
        }

        if (mediaTarget === "slideBackground" && mediaItemIndex !== null) {
          const slides = Array.isArray(node.props.slides)
            ? [...node.props.slides]
            : [];
          const slide = slides[mediaItemIndex];
          const entry =
            slide && typeof slide === "object"
              ? (slide as Record<string, unknown>)
              : {};
          slides[mediaItemIndex] = {
            ...entry,
            backgroundImage: mediaUrl,
            backgroundMediaId: item.id,
          };
          return { ...node, props: { ...node.props, slides } };
        }

        if (
          mediaTarget === "slideButtonIcon" &&
          mediaItemIndex !== null &&
          mediaButtonIndex !== null
        ) {
          const slides = Array.isArray(node.props.slides)
            ? [...node.props.slides]
            : [];
          const slide = slides[mediaItemIndex];
          const entry =
            slide && typeof slide === "object"
              ? (slide as Record<string, unknown>)
              : {};
          const buttons = Array.isArray(entry.buttons) ? [...entry.buttons] : [];
          const button = buttons[mediaButtonIndex];
          const buttonEntry =
            button && typeof button === "object"
              ? (button as Record<string, unknown>)
              : {};
          buttons[mediaButtonIndex] = {
            ...buttonEntry,
            iconImage: mediaUrl,
            iconMediaId: item.id,
          };
          slides[mediaItemIndex] = { ...entry, buttons };
          return { ...node, props: { ...node.props, slides } };
        }

        if (mediaTarget === "carouselItem" && mediaItemIndex !== null) {
          const key = node.type === "image-carousel" || node.type === "image-gallery" ? "images" : "items";
          const items = Array.isArray(node.props[key]) ? [...(node.props[key] as unknown[])] : [];
          const current = items[mediaItemIndex];
          const entry =
            current && typeof current === "object"
              ? (current as Record<string, unknown>)
              : typeof current === "string"
                ? { alt: "" }
                : {};
          items[mediaItemIndex] = { ...entry, url: mediaUrl, mediaId: item.id };
          return { ...node, props: { ...node.props, [key]: items } };
        }

        return {
          ...node,
          props: {
            ...node.props,
            src: mediaUrl,
            image: mediaUrl,
            alt: item.altText || node.props.alt || "",
            title: item.title || node.props.title || "",
            mediaId: item.id,
          },
        };
      }),
    );

    setMediaPickerOpen(false);
    setImageUploadOpen(false);
    setMediaItemIndex(null);
    setMediaButtonIndex(null);
  };

  const saveGlobalStylesToSite = async () => {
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
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save site Global Styles.");
      }
      setGlobalStyles(result.globalStyles as BuilderGlobalStyles);
      setMessage(result.message || "Global Styles saved for the site.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save site Global Styles.");
    } finally {
      setSaving(false);
    }
  };

  const saveDocument = async (nextStatus: "DRAFT" | "PUBLISHED") => {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/builder/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentKey,
          kind: target.kind,
          title,
          slug: target.slug ?? null,
          targetId: target.id ?? null,
          postTypeSlug: target.postTypeSlug ?? null,
          status: nextStatus,
          layout,
          settings,
          globalStyles,
          conditions,
          revisionMessage:
            nextStatus === "PUBLISHED"
              ? `Published from Builder - ${new Date().toLocaleString()}`
              : undefined,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save builder.");
      }

      setStatus(nextStatus);
      setMessage(result.message || "Saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save builder.");
    } finally {
      setSaving(false);
    }
  };

  const loadRevisions = async () => {
    setRevisionOpen(true);
    setRevisionLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/builder/documents?documentKey=${encodeURIComponent(
          documentKey,
        )}&action=revisions`,
        {
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load revision history.");
      }

      setRevisions(Array.isArray(result.revisions) ? result.revisions : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load revisions.",
      );
    } finally {
      setRevisionLoading(false);
    }
  };

  const restoreRevision = async (revisionId: string) => {
    const confirmed = window.confirm(
      "Restore this revision? Your current document will be replaced.",
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/builder/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "restore",
          documentKey,
          revisionId,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to restore revision.");
      }

      setRevisionOpen(false);
      await loadDocument();

      setMessage(result.message || "Revision restored successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to restore revision.",
      );
    } finally {
      setSaving(false);
    }
  };

  const exportDocument = () => {
    const data = {
      format: "connect-broadband-builder",
      version: 1,
      exportedAt: new Date().toISOString(),
      kind: target.kind,
      title,
      layout,
      settings,
      globalStyles,
      conditions,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `${
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "builder-template"
    }.json`;

    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importDocument = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setImporting(true);
    setError("");
    setMessage("");

    try {
      const parsed = JSON.parse(await file.text()) as Record<string, unknown>;

      const importedLayout = parsed.layout as BuilderLayout;

      if (
        !importedLayout ||
        importedLayout.version !== 1 ||
        !Array.isArray(importedLayout.root)
      ) {
        throw new Error("Invalid builder JSON file.");
      }

      const importedIds = getAllNodeIds(importedLayout.root);

      if (
        importedIds.length > 500 ||
        new Set(importedIds).size !== importedIds.length
      ) {
        throw new Error(
          "Imported template contains invalid or duplicate elements.",
        );
      }

      const nextRoot = structuredClone(importedLayout.root);

      setLayout({
        version: 1,
        root: nextRoot,
      });

      setHistory([
        {
          root: structuredClone(nextRoot),
        },
      ]);

      setHistoryIndex(0);

      if (typeof parsed.title === "string") {
        setTitle(parsed.title);
      }

      if (parsed.settings && typeof parsed.settings === "object") {
        setSettings(parsed.settings as Record<string, unknown>);
      }

      if (parsed.globalStyles && typeof parsed.globalStyles === "object") {
        setGlobalStyles(parsed.globalStyles as BuilderGlobalStyles);
      }

      if (parsed.conditions && typeof parsed.conditions === "object") {
        setConditions(parsed.conditions as Record<string, unknown>);
      }

      setSelectedId(null);

      setMessage("Template imported. Save Draft to store it in the database.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to import template.",
      );
    } finally {
      setImporting(false);
    }
  };

  const widgetGroups = useMemo(
    () =>
      BUILDER_WIDGET_CATEGORIES.map((category) => ({
        category,
        widgets: getBuilderWidgetsByCategory(category).filter((widget) =>
          `${category} ${widget.type} ${widget.label} ${widget.description}`
            .toLowerCase()
            .includes(widgetSearch.trim().toLowerCase()),
        ),
      })).filter((group) => group.widgets.length > 0),
    [widgetSearch],
  );

  const filteredMedia = mediaItems.filter((item) =>
    `${item.fileName || ""} ${item.originalName || ""}`
      .toLowerCase()
      .includes(mediaSearch.toLowerCase()),
  );

  const isImageNode =
    selectedNode &&
    ["image", "site-logo", "featured-image"].includes(
      selectedNode.type,
    );

  const setGlobalColor = (id: string, value: string) => {
    setGlobalStyles((current) => ({
      ...current,
      colors: current.colors.map((color) =>
        color.id === id ? { ...color, value } : color,
      ),
    }));
  };

  const setGlobalFont = (id: string, family: string) => {
    setGlobalStyles((current) => ({
      ...current,
      fonts: current.fonts.map((font) =>
        font.id === id ? { ...font, family } : font,
      ),
    }));
  };

  const setGlobalColorName = (id: string, name: string) => {
    setGlobalStyles((current) => ({
      ...current,
      colors: current.colors.map((color) => color.id === id ? { ...color, name } : color),
    }));
  };

  const setGlobalFontDetails = (id: string, patch: Partial<BuilderGlobalStyles["fonts"][number]>) => {
    setGlobalStyles((current) => ({
      ...current,
      fonts: current.fonts.map((font) => font.id === id ? { ...font, ...patch } : font),
    }));
  };

  const addGlobalColor = () => {
    setGlobalStyles((current) => {
      const id = `custom-color-${Date.now().toString(36)}`;
      return { ...current, colors: [...current.colors, { id, name: "New Color", value: "#3984e8" }] };
    });
  };

  const addGlobalFont = () => {
    setGlobalStyles((current) => {
      const id = `custom-font-${Date.now().toString(36)}`;
      return { ...current, fonts: [...current.fonts, { id, name: "New Font", family: "Arial, sans-serif", weight: "400", size: "16px", lineHeight: "1.5" }] };
    });
  };

  const replaceGlobalTokenReferences = (value: unknown, variableName: string, replacement: string): unknown => {
    if (typeof value === "string") {
      const escapedName = variableName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(`var\\(\\s*${escapedName}\\s*(?:,\\s*[^)]*)?\\)`, "g");
      return value.replace(pattern, replacement);
    }
    if (Array.isArray(value)) return value.map((entry) => replaceGlobalTokenReferences(entry, variableName, replacement));
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, entry]) => [key, replaceGlobalTokenReferences(entry, variableName, replacement)]));
    }
    return value;
  };

  const deleteGlobalColor = (id: string) => {
    const token = globalStyles.colors.find((color) => color.id === id);
    if (!token) return;
    const nextRoot = layout.root.map((node) => replaceGlobalTokenReferences(node, `--builder-color-${id}`, token.value) as BuilderNode);
    commitRoot(nextRoot);
    setGlobalStyles((current) => ({ ...current, colors: current.colors.filter((color) => color.id !== id) }));
  };

  const deleteGlobalFont = (id: string) => {
    const token = globalStyles.fonts.find((font) => font.id === id);
    if (!token) return;
    let nextRoot = layout.root.map((node) => replaceGlobalTokenReferences(node, `--builder-font-${id}`, token.family) as BuilderNode);
    if (token.weight) nextRoot = nextRoot.map((node) => replaceGlobalTokenReferences(node, `--builder-font-weight-${id}`, token.weight!) as BuilderNode);
    if (token.size) nextRoot = nextRoot.map((node) => replaceGlobalTokenReferences(node, `--builder-font-size-${id}`, token.size!) as BuilderNode);
    if (token.lineHeight) nextRoot = nextRoot.map((node) => replaceGlobalTokenReferences(node, `--builder-font-line-height-${id}`, token.lineHeight!) as BuilderNode);
    commitRoot(nextRoot);
    setGlobalStyles((current) => ({ ...current, fonts: current.fonts.filter((font) => font.id !== id) }));
  };

  const updateSetting = (key: string, value: unknown) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const inspectorTabs = isLayoutNode
    ? (["layout", "style", "advanced"] as const)
    : (["content", "style", "advanced"] as const);
  const activeInspectorTab =
    inspectorTabs.find((tab) => tab === inspectorTab) ||
    (isLayoutNode ? "layout" : "content");

  const selectedPadding = getResponsiveValue(selectedNode?.styles.padding, device);
  const selectedMargin = getResponsiveValue(selectedNode?.styles.margin, device);

  const loadLinkSuggestions = () => {
    if (linkSuggestionsLoaded) return Promise.resolve();
    if (linkSuggestionsRequest.current) return linkSuggestionsRequest.current;

    const request = (async () => {
      const endpoints = [
        "/api/admin/pages",
        "/api/admin/posts",
        "/api/admin/posts/taxonomies/categories",
        "/api/admin/posts/taxonomies/tags",
      ];
      const responses = await Promise.all(
        endpoints.map((endpoint) =>
          fetch(endpoint, { cache: "no-store" }),
        ),
      );
      const failedResponse = responses.find((response) => !response.ok);
      if (failedResponse) {
        throw new Error(`Could not load link suggestions (${failedResponse.status}).`);
      }

      const [pageData, postData, categoryData, tagData] = await Promise.all(
        responses.map((response) => response.json()),
      );
      const suggestions: LinkSuggestion[] = [{ label: "Homepage", value: "/" }];
      const addItems = (
        items: unknown,
        label: string,
        getValue: (item: Record<string, unknown>) => string,
      ) => {
        if (!Array.isArray(items)) return;
        for (const item of items) {
          if (!item || typeof item !== "object") continue;
          const record = item as Record<string, unknown>;
          const value = getValue(record);
          if (!value) continue;
          suggestions.push({
            label: `${label}: ${String(record.title || record.name || record.slug || value)}`,
            value,
          });
        }
      };

      addItems(pageData?.pages, "Page", (page) =>
        typeof page.permalink === "string"
          ? page.permalink
          : typeof page.slug === "string"
            ? `/${page.slug}/`
            : "",
      );
      addItems(
        Array.isArray(postData?.posts)
          ? postData.posts.filter(
              (post: Record<string, unknown>) => post.status === "PUBLISHED",
            )
          : [],
        "Post",
        (post) => (typeof post.permalink === "string" ? post.permalink : ""),
      );
      addItems(categoryData?.categories, "Category", (category) =>
        typeof category.slug === "string"
          ? `/blog/category/${category.slug}`
          : "",
      );
      addItems(tagData?.tags, "Tag", (tag) =>
        typeof tag.slug === "string" ? `/blog/tag/${tag.slug}` : "",
      );

      const uniqueSuggestions = Array.from(
        new Map(
          suggestions.map((suggestion) => [suggestion.value, suggestion]),
        ).values(),
      );
      setLinkSuggestions(uniqueSuggestions);
      setLinkSuggestionsLoaded(true);
    })()
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load link suggestions.",
        );
      })
      .finally(() => {
        linkSuggestionsRequest.current = null;
      });

    linkSuggestionsRequest.current = request;
    return request;
  };

  const renderContentPanel = () => {
    if (!selectedNode) return null;

    const node = selectedNode;
    const deviceProps = resolveBuilderProps(node.props, device);
    const sideImagePosition = ["left", "right"].includes(
      String(node.props.imagePosition),
    );
    const imageAlignmentValue = String(deviceProps.imageAlignment || "center");
    const imageAlignmentControlValue = sideImagePosition
      ? imageAlignmentValue === "left"
        ? "top"
        : imageAlignmentValue === "right"
          ? "bottom"
          : imageAlignmentValue
      : imageAlignmentValue === "top"
        ? "left"
        : imageAlignmentValue === "bottom"
          ? "right"
          : imageAlignmentValue;
    const slideEntries = Array.isArray(node.props.slides)
      ? node.props.slides.map((slide) =>
          slide && typeof slide === "object"
            ? (slide as Record<string, unknown>)
            : typeof slide === "string"
              ? { backgroundImage: slide }
              : {},
        )
      : [];
    const updateSlideFields = (
      index: number,
      fields: Record<string, unknown>,
    ) => {
      const slides = [...slideEntries];
      slides[index] = { ...slides[index], ...fields };
      updateProps("slides", slides);
    };
    const updateSlide = (index: number, key: string, value: unknown) =>
      updateSlideFields(index, { [key]: value });
    const updateSlideButton = (
      slideIndex: number,
      buttonIndex: number,
      key: string,
      value: unknown,
    ) => {
      const slide = slideEntries[slideIndex] || {};
      const buttons = Array.isArray(slide.buttons)
        ? [...slide.buttons]
        : [];
      const currentButton = buttons[buttonIndex];
      const button =
        currentButton && typeof currentButton === "object"
          ? (currentButton as Record<string, unknown>)
          : {};
      buttons[buttonIndex] = { ...button, [key]: value };
      updateSlide(slideIndex, "buttons", buttons);
    };
    const removeSlide = (index: number) => {
      updateProps(
        "slides",
        slideEntries.filter((_, slideIndex) => slideIndex !== index),
      );
    };
    const moveSlide = (index: number, offset: number) => {
      const target = index + offset;
      if (target < 0 || target >= slideEntries.length) return;
      const slides = [...slideEntries];
      [slides[index], slides[target]] = [slides[target], slides[index]];
      updateProps("slides", slides);
    };
    const slideButtonList = (slide: Record<string, unknown>) => {
      const buttons = Array.isArray(slide.buttons)
        ? slide.buttons
            .filter((button) => button && typeof button === "object")
            .map((button) => button as Record<string, unknown>)
            .slice(0, 3)
        : [];
      const defaults = [
        { text: "Learn More", url: "", width: "fit-content" },
        { text: "Get Started", url: "", width: "fit-content" },
      ];
      while (buttons.length < 2) buttons.push(defaults[buttons.length]);
      return buttons;
    };
    const repeaterKey = node.type === "tabs" ? "tabs" : node.type === "social-icons" ? "icons" : node.type === "icon-list" ? "items" : "items";
    const repeaterItems = Array.isArray(node.props[repeaterKey])
      ? (node.props[repeaterKey] as unknown[]).map((item) => item && typeof item === "object" ? item as Record<string, unknown> : {})
      : [];
    const updateRepeaterItem = (index: number, patch: Record<string, unknown>) => {
      const next = [...repeaterItems];
      next[index] = { ...(next[index] || {}), ...patch };
      updateProps(repeaterKey, next);
    };
    const addRepeaterItem = () => {
      const base = node.type === "social-icons"
        ? { id: `social-${Date.now()}`, name: "Social", label: "Social", iconName: "Globe", url: "" }
        : node.type === "icon-list"
          ? { id: `icon-item-${Date.now()}`, text: "New list item", iconName: "Check", iconImage: "", linkType: "normal", dynamicLink: "current-page", url: "", linkTarget: "_self" }
          : node.type === "price-list"
            ? { id: `price-${Date.now()}`, title: "Item", price: "", description: "" }
            : { id: `item-${Date.now()}`, title: `Item ${repeaterItems.length + 1}`, content: "" };
      updateProps(repeaterKey, [...repeaterItems, base]);
    };
    const removeRepeaterItem = (index: number) => updateProps(repeaterKey, repeaterItems.filter((_, i) => i !== index));
    const duplicateRepeaterItem = (index: number) => {
      const source = repeaterItems[index];
      if (!source) return;
      const copy = { ...source, id: `${String(source.id || repeaterKey)}-copy-${Date.now()}` };
      const next = [...repeaterItems];
      next.splice(index + 1, 0, copy);
      updateProps(repeaterKey, next);
    };

    return (
      <>
        <ControlGroup title="General" defaultOpen>
          <TextControl
            label="Element Name"
            value={node.label}
            onChange={updateLabel}
          />

          {LAYOUT_TYPES.has(node.type) && (
            <SelectControl
              label="HTML Tag"
              value={String(node.advanced?.htmlTag || (node.type === "section" ? "section" : "div"))}
              options={["section", "div", "header", "footer", "nav", "main", "article", "aside"].map((value) => ({
                label: value,
                value,
              }))}
              onChange={(value) => updateAdvanced("htmlTag", value)}
            />
          )}

          {node.type === "alert" && (
            <>
              <TextControl label="Title" value={String(node.props.title || "")} onChange={(value) => updateProps("title", value)} />
              <Field label="Message / Description"><BuilderRichTextEditor value={String(node.props.message || "")} onChange={(value) => updateProps("message", value)} height={220} minHeight={180} /></Field>
              <SelectControl label="Type" value={String(node.props.alertType || "info")} options={[{ label: "Info", value: "info" }, { label: "Success", value: "success" }, { label: "Warning", value: "warning" }, { label: "Danger", value: "danger" }]} onChange={(value) => updateProps("alertType", value)} />
              <Field label="Dismiss Icon"><input type="checkbox" checked={node.props.dismissible !== false} onChange={(event) => updateProps("dismissible", event.target.checked)} /></Field>
              {node.props.dismissible !== false ? (
                <Field label="Icon">
                  <button
                    type="button"
                    style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                    onClick={() => setIconPickerTarget({ kind: "nodeProp", key: "dismissIcon", value: String(node.props.dismissIcon || "X") })}
                  >
                    {(() => {
                      const IconPreview = themeIcons[String(node.props.dismissIcon || "X")];
                      return IconPreview ? createElement(IconPreview, { size: 16 }) : <X size={16} />;
                    })()}
                    {String(themeIconLabels[String(node.props.dismissIcon || "X")] || node.props.dismissIcon || "X")}
                  </button>
                </Field>
              ) : null}
            </>
          )}

          {node.type === "image-gallery" && (
            <ControlGroup title="Gallery Images" defaultOpen>
              <div style={{ display: "flex", gap: 7, marginBottom: 10 }}>
                <button type="button" style={{ ...BUTTON_STYLE, flex: 1 }} onClick={() => void openMediaLibrary("carouselItem", Array.isArray(node.props.images) ? node.props.images.length : 0)}><ImageIcon size={14} /> Add from Media Library</button>
                <button type="button" style={BUTTON_STYLE} onClick={() => updateProps("images", [...(Array.isArray(node.props.images) ? node.props.images : []), { url: "", alt: "", caption: "" }])}><Plus size={14} /> URL</button>
              </div>
              {(Array.isArray(node.props.images) ? node.props.images : []).map((raw, index) => {
                const item = raw && typeof raw === "object" ? raw as Record<string, unknown> : { url: String(raw || "") };
                const galleryItems = Array.isArray(node.props.images) ? node.props.images : [];
                return (
                  <details key={`${node.id}-gallery-edit-${index}`} name={`connect-builder-gallery-${node.id}`} open={index === 0} style={{ border: "1px solid #e2e8f0", borderRadius: 8, marginBottom: 8, background: "#fff" }}>
                    <summary style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 12px", cursor: "pointer", listStyle: "none", fontWeight: 700, color: "#334155" }}>
                      <span>Image {index + 1}{item.alt ? ` — ${String(item.alt)}` : ""}</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <button type="button" aria-label="Duplicate gallery image" title="Duplicate item" style={BUTTON_STYLE} onClick={(event) => { event.preventDefault(); event.stopPropagation(); const copy = { ...item, id: `gallery-${Date.now()}-${index}` }; updateProps("images", [...galleryItems.slice(0, index + 1), copy, ...galleryItems.slice(index + 1)]); }}><Copy size={14} /></button>
                        <button type="button" aria-label="Delete gallery image" title="Delete item" style={{ ...BUTTON_STYLE, color: "#b91c1c" }} onClick={(event) => { event.preventDefault(); event.stopPropagation(); updateProps("images", galleryItems.filter((_, imageIndex) => imageIndex !== index)); }}><Trash2 size={14} /></button>
                      </span>
                    </summary>
                    <div style={{ padding: 10, borderTop: "1px solid #e2e8f0" }}>
                      <TextControl label={`Image ${index + 1} URL`} value={String(item.url || item.src || "")} onChange={(value) => { const items = [...(node.props.images as unknown[])]; items[index] = { ...item, url: value }; updateProps("images", items); }} />
                      <TextControl label="Alt Text" value={String(item.alt || "")} onChange={(value) => { const items = [...(node.props.images as unknown[])]; items[index] = { ...item, alt: value }; updateProps("images", items); }} />
                      <TextControl label="Caption" value={String(item.caption || "")} onChange={(value) => { const items = [...(node.props.images as unknown[])]; items[index] = { ...item, caption: value }; updateProps("images", items); }} />
                      <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => void openMediaLibrary("carouselItem", index)}><ImageIcon size={14} /> Choose from Media Library</button>
                    </div>
                  </details>
                );
              })}
              <TextControl label="Columns" type="number" value={String(node.props.columns || 3)} onChange={(value) => updateProps("columns", Math.max(1, Math.min(8, Number(value) || 1)))} />
              <UnitControl label="Image Gap" value={String(node.props.gap || "10px")} onChange={(value) => updateProps("gap", value)} allowAuto={false} />
              <SelectControl label="Image Ratio" value={String(node.props.imageRatio || "auto")} options={[{ label: "Original", value: "auto" }, { label: "Square 1:1", value: "1 / 1" }, { label: "Landscape 4:3", value: "4 / 3" }, { label: "Wide 16:9", value: "16 / 9" }, { label: "Portrait 3:4", value: "3 / 4" }]} onChange={(value) => updateProps("imageRatio", value)} />
              <SelectControl label="Link To" value={String(node.props.linkTo || "none")} options={[{ label: "None", value: "none" }, { label: "Media File", value: "media" }]} onChange={(value) => updateProps("linkTo", value)} />
              <Field label="Enable Lightbox"><input type="checkbox" checked={node.props.lightbox !== false} onChange={(event) => updateProps("lightbox", event.target.checked)} /></Field>
              <Field label="Show Captions"><input type="checkbox" checked={Boolean(node.props.caption)} onChange={(event) => updateProps("caption", event.target.checked)} /></Field>
            </ControlGroup>
          )}

          {node.type === "menu-anchor" && (
            <TextControl label="Anchor ID" value={String(node.props.anchorId || "section-anchor")} onChange={(value) => updateProps("anchorId", value.replace(/[^a-zA-Z0-9_-]/g, "-"))} placeholder="section-anchor" />
          )}

          {node.type === "read-more" && (
            <>
              <TextControl label="Link Text" value={String(node.props.text || "Read More")} onChange={(value) => updateProps("text", value)} />
              <TextControl label="Link URL" value={String(node.props.url || "#more")} onChange={(value) => updateProps("url", value)} list="builder-link-targets" onFocus={() => void loadLinkSuggestions()} />
              <SelectControl label="Link Target" value={String(node.props.target || "_self")} options={[{ label: "Same Window", value: "_self" }, { label: "New Window", value: "_blank" }]} onChange={(value) => updateProps("target", value)} />
            </>
          )}

          {node.type === "heading" && (
            <>
              <TextControl
                label="Heading Text"
                value={String(node.props.text || "")}
                onChange={(value) => updateProps("text", value)}
              />

              <SelectControl
                label="Link Type"
                value={String(node.props.linkType || "normal")}
                options={[
                  { label: "Normal Link", value: "normal" },
                  { label: "Dynamic Link", value: "dynamic" },
                ]}
                onChange={(value) => updateProps("linkType", value)}
              />
              {node.props.linkType === "dynamic" ? (
                <SelectControl
                  label="Dynamic Link"
                  value={String(node.props.dynamicLink || "current-page")}
                  options={[
                    { label: "Current Page", value: "current-page" },
                    { label: "Homepage", value: "homepage" },
                  ]}
                  onChange={(value) => updateProps("dynamicLink", value)}
                />
              ) : (
                <TextControl
                  label="Link"
                  value={String(node.props.link || "")}
                  onChange={(value) => updateProps("link", value)}
                  placeholder="https://example.com or /page"
                  list="builder-link-targets"
                  onFocus={() => void loadLinkSuggestions()}
                />
              )}
              {node.props.linkType !== "dynamic" && (
                <SelectControl
                  label="Link Target"
                  value={String(node.props.linkTarget || "_self")}
                  options={[
                    { label: "Same Window", value: "_self" },
                    { label: "New Window", value: "_blank" },
                  ]}
                  onChange={(value) => updateProps("linkTarget", value)}
                />
              )}

              <SelectControl
                label="HTML Tag"
                value={String(node.props.level || "h2")}
                options={["h1", "h2", "h3", "h4", "h5", "h6"].map((value) => ({
                  label: value.toUpperCase(),
                  value,
                }))}
                onChange={(value) => updateProps("level", value)}
              />
            </>
          )}

          {node.type === "text" && (
            <>
              <Field label="Text Content â€” Visual Editor">
                <BuilderRichTextEditor
                  value={String(node.props.content || "")}
                  onChange={(value) => updateProps("content", value)}
                />
              </Field>
              <Field label="Drop Cap">
                <input
                  type="checkbox"
                  checked={node.props.dropCap === true}
                  onChange={(event) => updateProps("dropCap", event.target.checked)}
                />
              </Field>
              <SelectControl
                label="Columns"
                value={String(deviceProps.textColumns || "")}
                options={[
                  { label: "Default", value: "" },
                  ...Array.from({ length: 10 }, (_, index) => ({
                    label: String(index + 1),
                    value: String(index + 1),
                  })),
                ]}
                onChange={(value) => updateResponsiveProp("textColumns", value)}
              />
              <RangeUnitControl
                label="Columns Gap"
                value={String(deviceProps.textColumnGap || "20px")}
                onChange={(value) => updateResponsiveProp("textColumnGap", value)}
                min={0}
                max={100}
              />
              <p style={{ margin: "-2px 0 12px", color: "#64748b", fontSize: 12, lineHeight: 1.5 }}>
                Use the Code button in the editor toolbar to edit HTML. For widget-specific CSS, use Advanced â†’ Custom CSS; the selector is scoped to this widget.
              </p>
            </>
          )}

          {node.type === "html" && (
            <>
              <Field label="HTML Content">
                <textarea
                  rows={14}
                  value={String(node.props.html || "")}
                  onChange={(event) => updateProps("html", event.target.value)}
                  placeholder={'<div class="custom-block">Your HTML here</div>'}
                  spellCheck={false}
                  style={{ ...CONTROL_STYLE, minHeight: 260, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 12 }}
                />
              </Field>
              <p style={{ margin: "-4px 0 10px", color: "#64748b", fontSize: 12 }}>HTML markup is sanitized on the public website. Script tags and inline event handlers are removed for security.</p>
            </>
          )}

          {node.type === "shortcode" && (
            <>
              <Field label="Shortcode">
                <textarea
                  rows={3}
                  value={String(node.props.shortcode || "")}
                  onChange={(event) => updateProps("shortcode", event.target.value)}
                  placeholder={'[connect_form id="FORM_ID"]'}
                  style={{ ...CONTROL_STYLE, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
                />
              </Field>
              <p style={{ margin: "-4px 0 10px", color: "#64748b", fontSize: 12 }}>Supported shortcodes: [connect_form id=&quot;FORM_ID&quot;] or [connect_lead_generation]. Lead Generation opens the Connect New Connection form.</p>
            </>
          )}

          {node.type === "button" && (
            <>
              <TextControl
                label="Button Text"
                value={String(node.props.text || "")}
                onChange={(value) => updateProps("text", value)}
              />

              <TextControl
                label="Link URL"
                value={String(node.props.url || "")}
                onChange={(value) => updateProps("url", value)}
                list="builder-link-targets"
                onFocus={() => void loadLinkSuggestions()}
              />

              <SelectControl
                label="Link Target"
                value={String(node.props.target || "_self")}
                options={[
                  { label: "Same Window", value: "_self" },
                  { label: "New Window", value: "_blank" },
                ]}
                onChange={(value) => updateProps("target", value)}
              />

              <Field label="Icon">
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%" }}
                  onClick={() =>
                    setIconPickerTarget({
                      kind: "button",
                      value: String(node.props.iconName || ""),
                    })
                  }
                >
                  {(() => {
                    const SelectedIcon = themeIcons[String(node.props.iconName || "")];
                    return SelectedIcon ? <SelectedIcon size={16} /> : <Search size={16} />;
                  })()}
                  {String(themeIconLabels[String(node.props.iconName || "")] || node.props.iconName || "No Icon â€” choose icon")}
                </button>
              </Field>

              <TextControl
                label="Icon Text"
                value={String(node.props.icon || "")}
                onChange={(value) => updateProps("icon", value)}
                placeholder="Optional symbol or text"
              />

              <div style={{ marginBottom: 12 }}>
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%" }}
                  onClick={() => void openMediaLibrary("widgetIcon")}
                >
                  <ImageIcon size={15} />
                  Choose Icon Image
                </button>
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%", marginTop: 6 }}
                  onClick={() => openImageUpload("widgetIcon")}
                >
                  <Upload size={15} />
                  Upload Icon Image
                </button>
                {typeof node.props.iconImage === "string" && node.props.iconImage ? (
                  <img
                    src={safeMediaUrl(node.props.iconImage)}
                    alt=""
                    style={{ display: "block", maxWidth: 48, maxHeight: 48, marginTop: 8 }}
                  />
                ) : null}
                {node.props.iconImage ? (
                  <button
                    type="button"
                    style={{ ...BUTTON_STYLE, width: "100%", marginTop: 6 }}
                    onClick={() => clearProps("iconImage", "iconImageId")}
                  >
                    <X size={15} /> Remove Icon Image
                  </button>
                ) : null}
              </div>

              <SegmentedControl
                label="Icon Position"
                value={String(deviceProps.iconPosition || "before")}
                options={[
                  { label: "", value: "before", title: "Before Text", icon: "ArrowLeft" },
                  { label: "", value: "after", title: "After Text", icon: "ArrowRight" },
                ]}
                onChange={(value) => updateResponsiveProp("iconPosition", value)}
              />

              <TextControl
                label="Tooltip"
                value={String(node.props.tooltip || "")}
                onChange={(value) => updateProps("tooltip", value)}
              />
            </>
          )}

          {isImageNode && node.type !== "site-logo" && (
            <>
              {typeof (node.props.src || node.props.image) === "string" &&
              (node.props.src || node.props.image) ? (
                <img
                  src={safeMediaUrl(String(node.props.src || node.props.image))}
                  alt={String(node.props.alt || "")}
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: 150,
                    objectFit: "contain",
                    marginBottom: 12,
                    border: "1px solid #e2e8f0",
                  }}
                />
              ) : null}
              <button
                type="button"
                style={{
                  ...BUTTON_STYLE,
                  width: "100%",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
                onClick={() => void openMediaLibrary("widget")}
              >
                <ImageIcon size={15} />
                Choose Image from Media Library
              </button>
              <button
                type="button"
                style={{
                  ...BUTTON_STYLE,
                  width: "100%",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
                onClick={() => openImageUpload()}
              >
                <Upload size={15} />
                Upload from Computer
              </button>
              {(node.props.src || node.props.image) ? (
                <button
                  type="button"
                  style={{
                    ...BUTTON_STYLE,
                    width: "100%",
                    justifyContent: "center",
                    marginBottom: 12,
                    color: "#b42318",
                  }}
                  onClick={() => clearProps("src", "image", "mediaId")}
                >
                  <X size={15} /> Remove Image Reference
                </button>
              ) : null}

              <TextControl
                label="Image URL"
                value={String(node.props.src || node.props.image || "")}
                onChange={(value) => updatePropsValues({ src: value, image: value })}
              />

              <TextControl
                label="Alternative Text"
                value={String(node.props.alt || "")}
                onChange={(value) => updateProps("alt", value)}
              />

              <TextControl
                label="Image Title"
                value={String(node.props.title || "")}
                onChange={(value) => updateProps("title", value)}
              />

              <TextControl
                label="Caption"
                value={String(node.props.caption || "")}
                onChange={(value) => updateProps("caption", value)}
              />
<TextControl
                label="Image Link"
                value={String(node.props.link || "")}
                onChange={(value) => updateProps("link", value)}
                list="builder-link-targets"
                onFocus={() => void loadLinkSuggestions()}
              />

              <SelectControl
                label="Link Target"
                value={String(node.props.linkTarget || "_self")}
                options={[
                  { label: "Same Window", value: "_self" },
                  { label: "New Window", value: "_blank" },
                ]}
                onChange={(value) => updateProps("linkTarget", value)}
              />

              <SelectControl
                label="Object Fit"
                value={String(node.props.objectFit || "cover")}
                options={["cover", "contain", "fill", "none"].map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={(value) => updateProps("objectFit", value)}
              />
            </>
          )}

          {node.type === "video" && (
            <>
              <ControlGroup title="Video" defaultOpen>
                <SelectControl
                  label="Video Type"
                  value={["auto", "youtube", "vimeo", "dailymotion", "videopress", "self-hosted"].includes(String(node.props.source || "auto")) ? String(node.props.source || "auto") : "auto"}
                  options={[
                    { label: "Auto Detect", value: "auto" },
                    { label: "YouTube", value: "youtube" },
                    { label: "Vimeo", value: "vimeo" },
                    { label: "Dailymotion", value: "dailymotion" },
                    { label: "VideoPress", value: "videopress" },
                    { label: "Self Hosted", value: "self-hosted" },
                  ]}
                  onChange={(value) => updateProps("source", value)}
                />
                <TextControl
                  label="Link"
                  value={String(node.props.url || "")}
                  onChange={(value) => updateProps("url", value)}
                  placeholder="YouTube, Vimeo or .mp4 URL"
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginBottom: 10 }}>
                  <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => void openMediaLibrary("videoFile")}>
                    <Video size={14} /> Choose Video
                  </button>
                  <Link href="/admin/media" target="_blank" rel="noopener noreferrer" style={{ ...BUTTON_STYLE, width: "100%", textDecoration: "none" }}>
                    <Upload size={14} /> Upload Video
                  </Link>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginBottom: 10 }}>
                  <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => void openMediaLibrary("videoPoster")}>
                    <ImageIcon size={14} /> Choose Poster
                  </button>
                  <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => openImageUpload("videoPoster")}>
                    <Upload size={14} /> Upload Poster
                  </button>
                </div>
                {node.props.url ? (
                  <button type="button" style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 10, color: "#b42318" }} onClick={() => clearProps("url", "mediaId")}>
                    <X size={15} /> Remove Video
                  </button>
                ) : null}
                <TextControl label="Start Time (Sec)" type="number" value={String(node.props.startTime ?? "")} onChange={(value) => updateProps("startTime", value === "" ? "" : Math.max(0, Number(value) || 0))} />
                <TextControl label="End Time (Sec)" type="number" value={String(node.props.endTime ?? "")} onChange={(value) => updateProps("endTime", value === "" ? "" : Math.max(0, Number(value) || 0))} />
                <SelectControl label="Video Style" value={node.props.lightbox ? "popup" : "inline"} options={[{ label: "Inline", value: "inline" }, { label: "Popup", value: "popup" }]} onChange={(value) => updateProps("lightbox", value === "popup")} />
{node.props.lightbox ? (
                  <>
                                    <SelectControl label="Button Style" value={String(node.props.buttonStyle || "icon")} options={[{ label: "Icon", value: "icon" }, { label: "Text", value: "text" }]} onChange={(value) => updateProps("buttonStyle", value)} />
                                    <Field label="Button Icon">
                                      <button type="button" style={{ ...BUTTON_STYLE, width: "100%", minHeight: 76, justifyContent: "center", background: "#f1f3f5", borderStyle: "dashed" }} onClick={() => setIconPickerTarget({ kind: "nodeProp", key: "playIconName", value: String(node.props.playIconName || "Play") })}>
                                        {(() => { const PlayPreview = themeIcons[String(node.props.playIconName || "Play")]; return PlayPreview ? <PlayPreview size={30} /> : <span aria-hidden="true">▶</span>; })()}
                                        <span>{String(themeIconLabels[String(node.props.playIconName || "Play")] || node.props.playIconName || "Choose Icon")}</span>
                                      </button>
                                    </Field>
                                    {node.props.buttonStyle === "text" ? <TextControl label="Button Text" value={String(node.props.playButtonText || "Play Video")} onChange={(value) => updateProps("playButtonText", value)} /> : null}
                                    <Field label="Active Glow"><input type="checkbox" checked={node.props.activeGlow !== false} onChange={(event) => updateProps("activeGlow", event.target.checked)} /></Field>
                                    <SelectControl label="Glow Animation Type" value={String(node.props.glowAnimationType || "ripple")} options={[{ label: "Ripple", value: "ripple" }, { label: "Pulse", value: "pulse" }, { label: "None", value: "none" }]} onChange={(value) => updateProps("glowAnimationType", value)} />

                  </>
                ) : null}
                <TextControl label="Poster Image URL" value={String(node.props.poster || "")} onChange={(value) => updateProps("poster", value)} />
                {node.props.poster ? (
                  <button type="button" style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 10, color: "#b42318" }} onClick={() => clearProps("poster", "posterMediaId")}>
                    <X size={15} /> Remove Poster
                  </button>
                ) : null}
                <p style={{ color: "#64748b", fontSize: 11, lineHeight: 1.5, margin: "6px 0 0" }}>
                  Upload MP4, WebM or MOV files in Admin Ã¢â€ â€™ Media, then choose them here.
                </p>
              </ControlGroup>

              <ControlGroup title="Video Options" defaultOpen>
                {([
                  ["autoplay", "Autoplay", false],
                  ["playOnMobile", "Play on Mobile", false],
                  ["muted", "Mute", false],
                  ["loop", "Loop", false],
                  ["controls", "Player Controls", true],
                  ["captions", "Captions", false],
                  ["privacyMode", "Privacy Mode", false],
                  ["lazyLoad", "Lazy Load", true],
                ] as const).map(([key, label, defaultValue]) => (
                  <Field key={key} label={label}>
                    <input type="checkbox" checked={node.props[key] === undefined ? defaultValue : Boolean(node.props[key])} onChange={(event) => updateProps(key, event.target.checked)} />
                  </Field>
                ))}
                <p style={{ color: "#64748b", fontSize: 11, lineHeight: 1.45, margin: "-2px 0 10px" }}>Unmuted videos may not autoplay in some browsers. Enable Mute for more reliable autoplay.</p>
                <SelectControl label="Suggested Videos" value={String(node.props.suggestedVideos || "any")} options={[{ label: "Any Videos", value: "any" }, { label: "Current Channel", value: "current-channel" }]} onChange={(value) => updateProps("suggestedVideos", value)} />
                <Field label="Modest Branding"><input type="checkbox" checked={Boolean(node.props.modestBranding)} onChange={(event) => updateProps("modestBranding", event.target.checked)} /></Field>
                <Field label="Show Video Title"><input type="checkbox" checked={node.props.showTitle !== false} onChange={(event) => updateProps("showTitle", event.target.checked)} /></Field>
                <Field label="Show Creator Portrait"><input type="checkbox" checked={node.props.showPortrait !== false} onChange={(event) => updateProps("showPortrait", event.target.checked)} /></Field>
                <Field label="Show Creator Byline"><input type="checkbox" checked={node.props.showByline !== false} onChange={(event) => updateProps("showByline", event.target.checked)} /></Field>
                <Field label="Show Dailymotion Info"><input type="checkbox" checked={node.props.showInfo !== false} onChange={(event) => updateProps("showInfo", event.target.checked)} /></Field>
                <Field label="Show Dailymotion Logo"><input type="checkbox" checked={node.props.showLogo !== false} onChange={(event) => updateProps("showLogo", event.target.checked)} /></Field>
                <TextControl label="Captions File URL (.vtt)" value={String(node.props.captionsUrl || "")} onChange={(value) => updateProps("captionsUrl", value)} />
                <TextControl label="Captions Language" value={String(node.props.captionsLanguage || "en")} onChange={(value) => updateProps("captionsLanguage", value)} />
                <TextControl label="Captions Label" value={String(node.props.captionsLabel || "Captions")} onChange={(value) => updateProps("captionsLabel", value)} />
                <Field label="Show Download Button"><input type="checkbox" checked={node.props.downloadButton !== false} onChange={(event) => updateProps("downloadButton", event.target.checked)} /></Field>
                <SelectControl label="Preload" value={String(node.props.preload || "metadata")} options={[{ label: "Metadata", value: "metadata" }, { label: "Auto", value: "auto" }, { label: "None", value: "none" }]} onChange={(value) => updateProps("preload", value)} />
              </ControlGroup>

{node.props.lightbox ? (
                              <ControlGroup title="Play Button" defaultOpen>
                                <Field label="Enable Image Overlay"><input type="checkbox" checked={Boolean(node.props.imageOverlay)} onChange={(event) => updateProps("imageOverlay", event.target.checked)} /></Field>
                                <Field label="Show Play Icon"><input type="checkbox" checked={node.props.playIcon !== false} onChange={(event) => updateProps("playIcon", event.target.checked)} /></Field>
                              </ControlGroup>
              ) : null}
            </>
          )}

          {node.type === "audio" && (
            <>
              <TextControl label="Audio File URL" value={String(node.props.url || "")} onChange={(value) => updateProps("url", value)} placeholder="MP3, WAV, OGG or M4A URL" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginBottom: 10 }}>
                <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => void openMediaLibrary("audioFile")}>
                  <Music size={14} /> Choose Audio
                </button>
                <Link href="/admin/media" target="_blank" rel="noopener noreferrer" style={{ ...BUTTON_STYLE, width: "100%", textDecoration: "none" }}>
                  <Upload size={14} /> Upload Audio
                </Link>
              </div>
              {node.props.url ? (
                <button type="button" style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 10, color: "#b42318" }} onClick={() => clearProps("url", "mediaId")}>
                  <X size={15} /> Remove Audio
                </button>
              ) : null}
              <TextControl label="Audio Title" value={String(node.props.title || "")} onChange={(value) => updateProps("title", value)} />
              {(["controls", "autoplay", "loop"] as const).map((key) => (
                <Field key={key} label={key[0].toUpperCase() + key.slice(1)}>
                  <input type="checkbox" checked={key === "controls" ? node.props.controls !== false : Boolean(node.props[key])} onChange={(event) => updateProps(key, event.target.checked)} />
                </Field>
              ))}
              <SelectControl label="Preload" value={String(node.props.preload || "metadata")} options={[{ label: "Metadata", value: "metadata" }, { label: "Auto", value: "auto" }, { label: "None", value: "none" }]} onChange={(value) => updateProps("preload", value)} />
            </>
          )}

          {node.type === "lottie" && (
            <>
              <TextControl label="Lottie JSON / .lottie URL" value={String(node.props.url || "")} onChange={(value) => updateProps("url", value)} placeholder="https://example.com/animation.json" />
              <Field label="Loop Animation"><input type="checkbox" checked={node.props.loop !== false} onChange={(event) => updateProps("loop", event.target.checked)} /></Field>
              <Field label="Autoplay"><input type="checkbox" checked={node.props.autoplay !== false} onChange={(event) => updateProps("autoplay", event.target.checked)} /></Field>
              <TextControl label="Playback Speed (0.1–4)" type="number" value={String(node.props.speed ?? 1)} onChange={(value) => updateProps("speed", Math.max(0.1, Math.min(4, Number(value) || 1)))} />
              <SelectControl label="Playback Mode" value={String(node.props.mode || "forward")} options={[{ label: "Forward", value: "forward" }, { label: "Reverse", value: "reverse" }, { label: "Bounce", value: "bounce" }]} onChange={(value) => updateProps("mode", value)} />
              <UnitControl label="Height" value={String(node.props.height || "240px")} onChange={(value) => updateProps("height", value)} />
              <p style={{ color: "#64748b", fontSize: 12 }}>Use a valid HTTPS or site-relative .json / .lottie animation URL.</p>
            </>
          )}

          {node.type === "site-title" && (
            <>
              <TextControl
                label="Site Title"
                value={String(node.props.text || "")}
                onChange={(value) => updateProps("text", value)}
              />
              <TextControl
                label="Site Title Link"
                value={String(node.props.link || "/")}
                onChange={(value) => updateProps("link", value)}
                list="builder-link-targets"
                onFocus={() => void loadLinkSuggestions()}
              />
            </>
          )}

          {node.type === "breadcrumbs" && (
            <>
              <TextControl
                label="Separator"
                value={String(node.props.separator || "/")}
                onChange={(value) => updateProps("separator", value)}
              />
              <Field label="Show Home Link">
                <input
                  type="checkbox"
                  checked={node.props.showHome !== false}
                  onChange={(event) => updateProps("showHome", event.target.checked)}
                />
              </Field>
            </>
          )}

          {node.type === "search-form" && (
            <>
              <TextControl
                label="Placeholder"
                value={String(node.props.placeholder || "Search...")}
                onChange={(value) => updateProps("placeholder", value)}
              />
              <TextControl
                label="Search Button Text"
                value={String(node.props.buttonText || "Search")}
                onChange={(value) => updateProps("buttonText", value)}
              />
              <Field label="Show Search Button">
                <input
                  type="checkbox"
                  checked={node.props.showButton !== false}
                  onChange={(event) => updateProps("showButton", event.target.checked)}
                />
              </Field>
            </>
          )}

          {node.type === "icon-box" && (
            <>
              <Field label="Icon Library">
                <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => setIconPickerTarget({ kind: "widget", value: String(node.props.iconName || "") })}>
                  {(() => { const SelectedIcon = themeIcons[String(node.props.iconName || "")]; return SelectedIcon ? <SelectedIcon size={16} /> : <Search size={16} />; })()}
                  {String(themeIconLabels[String(node.props.iconName || "")] || node.props.iconName || "No Icon â€” choose icon")}
                </button>
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 10 }}>
                <button type="button" style={BUTTON_STYLE} onClick={() => void openMediaLibrary("widgetIcon")}><ImageIcon size={14} /> Media Library</button>
                <button type="button" style={BUTTON_STYLE} onClick={() => openImageUpload("widgetIcon")}><Upload size={14} /> Upload</button>
              </div>
              {node.props.iconImage ? <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}><img src={safeMediaUrl(String(node.props.iconImage))} alt="" style={{ width: 42, height: 42, objectFit: "contain" }} /><button type="button" style={BUTTON_STYLE} onClick={() => clearProps("iconImage", "iconImageId")}>Remove image</button></div> : null}
              <UnitControl label="Icon Size" value={String(deviceProps.iconSize || "40px")} onChange={(value) => updateResponsiveProp("iconSize", value)} allowAuto={false} />
              <UnitControl label="Icon / Content Gap" value={String(deviceProps.gap || "12px")} onChange={(value) => updateResponsiveProp("gap", value)} allowAuto={false} />
              <ColorControl label="Icon Color" value={String(deviceProps.iconColor || "#3984e8")} onChange={(value) => updateResponsiveProp("iconColor", value)} />
              <TextControl
                label="Icon Symbol"
                value={String(node.props.symbol ?? "â˜…")}
                onChange={(value) => updateProps("symbol", value)}
              />
              <TextControl
                label="Title"
                value={String(node.props.title || "")}
                onChange={(value) => updateProps("title", value)}
              />
              <SelectControl
                label="Title HTML Tag"
                value={String(node.props.titleTag || "h3")}
                options={["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].map((value) => ({ label: value.toUpperCase(), value }))}
                onChange={(value) => updateProps("titleTag", value)}
              />
              <Field label="Short Description (Rich Text)">
                <BuilderRichTextEditor value={String(node.props.description || "")} onChange={(value) => updateProps("description", value)} height={220} minHeight={180} />
              </Field>
              <SelectControl
                label="Link Type"
                value={String(node.props.linkType || "normal")}
                options={[{ label: "Custom Link", value: "normal" }, { label: "Dynamic Link", value: "dynamic" }]}
                onChange={(value) => updateProps("linkType", value)}
              />
              {node.props.linkType === "dynamic" ? (
                <SelectControl
                  label="Dynamic Link"
                  value={String(node.props.dynamicLink || "current-page")}
                  options={[{ label: "Current Page", value: "current-page" }, { label: "Homepage", value: "homepage" }]}
                  onChange={(value) => updateProps("dynamicLink", value)}
                />
              ) : (
                <TextControl
                  label="Link URL"
                  value={String(node.props.link || "")}
                  onChange={(value) => updateProps("link", value)}
                  placeholder="https://example.com or /page/"
                  list="builder-link-targets"
                  onFocus={() => void loadLinkSuggestions()}
                />
              )}
              {node.props.linkType !== "dynamic" ? (
                <SelectControl label="Link Target" value={String(node.props.linkTarget || "_self")} options={[{ label: "Same Window", value: "_self" }, { label: "New Window", value: "_blank" }]} onChange={(value) => updateProps("linkTarget", value)} />
              ) : null}
              <SegmentedControl
                label="Content Alignment"
                value={String(deviceProps.contentAlignment || "center")}
                options={[
                  { label: "", value: "left", title: "Left", icon: "AlignLeft" },
                  { label: "", value: "center", title: "Center", icon: "AlignCenter" },
                  { label: "", value: "right", title: "Right", icon: "AlignRight" },
                  { label: "", value: "justify", title: "Justify", icon: "AlignJustify" },
                ]}
                onChange={(value) => updateResponsiveProp("contentAlignment", value)}
              />
              <SegmentedControl
                label="Icon Position"
                value={String(deviceProps.iconPosition || "top")}
                options={[
                  { label: "", value: "top", title: "Top", icon: "ArrowUp" },
                  { label: "", value: "bottom", title: "Bottom", icon: "ArrowDown" },
                  { label: "", value: "left", title: "Left", icon: "ArrowLeft" },
                  { label: "", value: "right", title: "Right", icon: "ArrowRight" },
                ]}
                onChange={(value) => updateResponsiveProp("iconPosition", value)}
              />
            </>
          )}

          {node.type === "image-box" && (
            <>
              
              {(node.props.image || node.props.src) ? (
                <img
                  src={safeMediaUrl(String(node.props.image || node.props.src))}
                  alt={String(node.props.alt || "")}
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: 160,
                    objectFit: "contain",
                    marginBottom: 10,
                    border: "1px solid #e2e8f0",
                    borderRadius: 6,
                    background: "#f8fafc",
                  }}
                />
              ) : (
                <div
                  style={{
                    display: "grid",
                    placeItems: "center",
                    minHeight: 104,
                    marginBottom: 10,
                    border: "1px dashed #cbd5e1",
                    borderRadius: 6,
                    background: "#f8fafc",
                    color: "#64748b",
                    fontSize: 12,
                  }}
                >
                  <span><ImageIcon size={20} /> Select an Image</span>
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "center" }}
                  onClick={() => void openMediaLibrary("widget")}
                >
                  <ImageIcon size={14} /> Media Library
                </button>
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "center" }}
                  onClick={() => openImageUpload("widget")}
                >
                  <Upload size={14} /> Upload Image
                </button>
              </div>
              {(node.props.image || node.props.src) ? (
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "center", marginBottom: 10, color: "#b42318" }}
                  onClick={() => clearProps("image", "src", "mediaId")}
                >
                  <X size={14} /> Remove Image
                </button>
              ) : null}
              <TextControl
                label="Image URL"
                value={String(node.props.image || node.props.src || "")}
                onChange={(value) => updatePropsValues({ image: value, src: value })}
                placeholder="https://..."
              />
              <TextControl
                label="Alternative Text"
                value={String(node.props.alt || "")}
                onChange={(value) => updateProps("alt", value)}
              />

              <TextControl
                label="Title"
                value={String(node.props.title || "")}
                onChange={(value) => updateProps("title", value)}
              />
              <SelectControl
                label="Title HTML Tag"
                value={String(node.props.titleTag || "h3")}
                options={["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].map((value) => ({ label: value.toUpperCase(), value }))}
                onChange={(value) => updateProps("titleTag", value)}
              />
              <Field label="Short Description (Rich Text)">
                <BuilderRichTextEditor value={String(node.props.description || "")} onChange={(value) => updateProps("description", value)} height={220} minHeight={180} />
              </Field>
              <TextControl label="Caption" value={String(node.props.caption || "")} onChange={(value) => updateProps("caption", value)} />
              <SelectControl
                label="Link Type"
                value={String(node.props.linkType || "normal")}
                options={[{ label: "Custom Link", value: "normal" }, { label: "Dynamic Link", value: "dynamic" }]}
                onChange={(value) => updateProps("linkType", value)}
              />
              {node.props.linkType === "dynamic" ? (
                <SelectControl
                  label="Dynamic Link"
                  value={String(node.props.dynamicLink || "current-page")}
                  options={[{ label: "Current Page", value: "current-page" }, { label: "Homepage", value: "homepage" }]}
                  onChange={(value) => updateProps("dynamicLink", value)}
                />
              ) : (
                <TextControl
                  label="Link URL"
                  value={String(node.props.link || "")}
                  onChange={(value) => updateProps("link", value)}
                  placeholder="https://example.com or /page/"
                  list="builder-link-targets"
                  onFocus={() => void loadLinkSuggestions()}
                />
              )}
              {node.props.linkType !== "dynamic" ? (
                <SelectControl label="Link Target" value={String(node.props.linkTarget || "_self")} options={[{ label: "Same Window", value: "_self" }, { label: "New Window", value: "_blank" }]} onChange={(value) => updateProps("linkTarget", value)} />
              ) : null}
              <SelectControl
                label="Image Position"
                value={String(node.props.imagePosition || "top")}
                options={["top", "bottom", "left", "right"].map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={(value) => updateProps("imagePosition", value)}
              />
              <SegmentedControl
                label="Image Alignment"
                value={imageAlignmentControlValue}
                options={
                  sideImagePosition
                    ? [
                        { label: "", value: "top", title: "Top", icon: "ArrowUp" },
                        { label: "", value: "center", title: "Center", icon: "AlignCenter" },
                        { label: "", value: "bottom", title: "Bottom", icon: "ArrowDown" },
                      ]
                    : [
                        { label: "", value: "left", title: "Left", icon: "AlignLeft" },
                        { label: "", value: "center", title: "Center", icon: "AlignCenter" },
                        { label: "", value: "right", title: "Right", icon: "AlignRight" },
                      ]
                }
                onChange={(value) => updateResponsiveProp("imageAlignment", value)}
              />
              <SegmentedControl
                label="Content Alignment"
                value={String(deviceProps.contentAlignment || "center")}
                options={[
                  { label: "", value: "left", title: "Left", icon: "AlignLeft" },
                  { label: "", value: "center", title: "Center", icon: "AlignCenter" },
                  { label: "", value: "right", title: "Right", icon: "AlignRight" },
                  { label: "", value: "justify", title: "Justify", icon: "AlignJustify" },
                ]}
                onChange={(value) => updateResponsiveProp("contentAlignment", value)}
              />
            </>
          )}

          {node.type === "counter" && (
            <>
              <TextControl label="Starting Number" type="number" value={String(node.props.start ?? 0)} onChange={(value) => updateProps("start", Number(value))} />
              <TextControl label="Ending Number" type="number" value={String(node.props.end ?? 100)} onChange={(value) => updateProps("end", Number(value))} />
              <TextControl label="Prefix" value={String(node.props.prefix || "")} onChange={(value) => updateProps("prefix", value)} />
              <TextControl label="Suffix" value={String(node.props.suffix || "")} onChange={(value) => updateProps("suffix", value)} />
              <TextControl label="Animation Duration (ms)" type="number" value={String(node.props.duration ?? 2000)} onChange={(value) => updateProps("duration", Math.max(100, Number(value) || 100))} />
              <Field label="Thousand Separator">
                <input type="checkbox" checked={node.props.thousandSeparator !== false && node.props.thousandSeparator !== "no"} onChange={(event) => updateProps("thousandSeparator", event.target.checked)} />
              </Field>
              {node.props.thousandSeparator !== false && node.props.thousandSeparator !== "no" ? (
                <SelectControl
                  label="Separator"
                  value={String(node.props.thousandSeparatorChar || "")}
                  options={[
                    { label: "Default (Comma)", value: "" },
                    { label: "Dot", value: "." },
                    { label: "Space", value: " " },
                    { label: "Underline", value: "_" },
                    { label: "Apostrophe", value: "'" },
                  ]}
                  onChange={(value) => updateProps("thousandSeparatorChar", value)}
                />
              ) : null}
              <TextControl label="Title" value={String(node.props.title || "")} onChange={(value) => updateProps("title", value)} />
              <SelectControl
                label="Title HTML Tag"
                value={String(node.props.titleTag || "div")}
                options={["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].map((value) => ({ label: value.toUpperCase(), value }))}
                onChange={(value) => updateProps("titleTag", value)}
              />
            </>
          )}

          {node.type === "progress" && (
            <>
              <TextControl label="Title" value={String(node.props.title || "")} onChange={(value) => updateProps("title", value)} />
              <TextControl label="Percentage" type="number" value={String(node.props.percentage ?? 0)} onChange={(value) => updateProps("percentage", Number(value))} />
              <SelectControl
                label="Title HTML Tag"
                value={String(node.props.titleTag || "span")}
                options={["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].map((value) => ({ label: value.toUpperCase(), value }))}
                onChange={(value) => updateProps("titleTag", value)}
              />
              <Field label="Display Title">
                <input type="checkbox" checked={node.props.titleDisplay !== false} onChange={(event) => updateProps("titleDisplay", event.target.checked)} />
              </Field>
              <SelectControl
                label="Type"
                value={String(node.props.progressType || "")}
                options={[{ label: "Default", value: "" }, ...["info", "success", "warning", "danger"].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }))]}
                onChange={(value) => updateProps("progressType", value)}
              />
              <Field label="Display Percentage">
                <input type="checkbox" checked={node.props.displayPercentage !== false} onChange={(event) => updateProps("displayPercentage", event.target.checked)} />
              </Field>
              <TextControl label="Inner Text" value={String(node.props.innerText || "")} onChange={(value) => updateProps("innerText", value)} />
            </>
          )}

          {(node.type === "rating" || node.type === "star-rating") && (
            <>
              <TextControl label="Rating" type="number" value={String(node.props.rating ?? 5)} onChange={(value) => updateProps("rating", Math.max(0, Math.min(Number(node.props.maxRating ?? 5), Number(value) || 0)))} />
              <TextControl label="Maximum Rating" type="number" value={String(node.props.maxRating ?? 5)} onChange={(value) => updateProps("maxRating", Math.max(1, Math.min(10, Number(value) || 5)))} />
              {node.type === "rating" ? (
                <SelectControl
                  label="Rating Icon"
                  value={String(node.props.ratingIcon || "star")}
                  options={[{ label: "Star", value: "star" }, { label: "Heart", value: "heart" }]}
                  onChange={(value) => updateProps("ratingIcon", value)}
                />
              ) : null}
              {node.type === "star-rating" ? (
                <>
                  <UnitControl label="Star Size" value={String(node.props.starSize || "20px")} onChange={(value) => updateProps("starSize", value)} allowAuto={false} />
                  <ColorControl label="Star Color" value={String(node.props.starColor || "#f59e0b")} onChange={(value) => updateProps("starColor", value)} />
                  <ColorControl label="Empty Star Color" value={String(node.props.emptyColor || "#dbe3ed")} onChange={(value) => updateProps("emptyColor", value)} />
                  <Field label="Show Rating Value"><input type="checkbox" checked={Boolean(node.props.showValue)} onChange={(event) => updateProps("showValue", event.target.checked)} /></Field>
                </>
              ) : null}
            </>
          )}

          {node.type === "testimonial" && (
            <details open name={`connect-builder-testimonial-${node.id}`} style={{ border: "1px solid #dbe3ed", borderRadius: 8, background: "#fff" }}>
              <summary style={{ padding: "10px 12px", cursor: "pointer", listStyle: "none", fontWeight: 700, color: "#334155" }}>Testimonial Item</summary>
              <div style={{ padding: 10, borderTop: "1px solid #e2e8f0" }}>
              <Field label="Quote (Rich Text)">
                <BuilderRichTextEditor value={String(node.props.quote || "")} onChange={(value) => updateProps("quote", value)} height={240} minHeight={190} />
              </Field>
              <TextControl label="Name" value={String(node.props.name || "")} onChange={(value) => updateProps("name", value)} />
              <TextControl label="Role" value={String(node.props.role || "")} onChange={(value) => updateProps("role", value)} />
            </div>
            </details>
          )}

          {node.type === "call-to-action" && (
            <>
              <TextControl label="Title" value={String(node.props.title || "")} onChange={(value) => updateProps("title", value)} />
              <Field label="Description (Rich Text)"><BuilderRichTextEditor value={String(node.props.description || "")} onChange={(value) => updateProps("description", value)} height={220} minHeight={180} /></Field>
              <TextControl label="Button Text" value={String(node.props.buttonText || "Learn More")} onChange={(value) => updateProps("buttonText", value)} />
              <TextControl
                label="Button URL"
                value={String(node.props.buttonUrl || "")}
                onChange={(value) => updateProps("buttonUrl", value)}
                list="builder-link-targets"
                onFocus={() => void loadLinkSuggestions()}
              />
            </>
          )}
          {node.type === "flip-box" && (
            <ControlGroup title="Front & Back Content" defaultOpen>
              <TextControl label="Front Title" value={String(node.props.frontTitle || "")} onChange={(value) => updateProps("frontTitle", value)} />
              <Field label="Front Description (Rich Text)"><BuilderRichTextEditor value={String(node.props.frontDescription || "")} onChange={(value) => updateProps("frontDescription", value)} height={220} minHeight={180} /></Field>
              <TextControl label="Back Title" value={String(node.props.backTitle || "")} onChange={(value) => updateProps("backTitle", value)} />
              <Field label="Back Description (Rich Text)"><BuilderRichTextEditor value={String(node.props.backDescription || "")} onChange={(value) => updateProps("backDescription", value)} height={220} minHeight={180} /></Field>
              <TextControl label="Flip Hint" value={String(node.props.flipHint || "Click to view more")} onChange={(value) => updateProps("flipHint", value)} />
              <TextControl label="Button Text" value={String(node.props.backButtonText || "Learn More")} onChange={(value) => updateProps("backButtonText", value)} />
              <TextControl label="Button URL" value={String(node.props.backButtonUrl || "#")} onChange={(value) => updateProps("backButtonUrl", value)} />
            </ControlGroup>
          )}

          {node.type === "countdown" && (
            <ControlGroup title="Countdown Settings" defaultOpen>
              <Field label="Target Date & Time"><input type="datetime-local" value={String(node.props.date || "").slice(0, 16)} onChange={(event) => updateProps("date", event.target.value)} style={CONTROL_STYLE} /></Field>
              {(["showDays", "showHours", "showMinutes", "showSeconds"] as const).map((key) => <Field key={key} label={`Show ${key.replace("show", "")}`}><input type="checkbox" checked={node.props[key] !== false} onChange={(event) => updateProps(key, event.target.checked)} /></Field>)}
              <TextControl label="Expired Message" value={String(node.props.expiredText || "The offer has ended.")} onChange={(value) => updateProps("expiredText", value)} />
            </ControlGroup>
          )}

          {node.type === "animated-headline" && (
            <ControlGroup title="Headline Content" defaultOpen>
              <TextControl label="Before Text" value={String(node.props.beforeText || "")} onChange={(value) => updateProps("beforeText", value)} />
              <Field label="Animated Words (one per line)"><textarea rows={5} value={Array.isArray(node.props.animatedText) ? (node.props.animatedText as string[]).join("\n") : ""} onChange={(event) => updateProps("animatedText", event.target.value.split("\n").map((value) => value.trim()).filter(Boolean))} style={CONTROL_STYLE} /></Field>
              <TextControl label="After Text" value={String(node.props.afterText || "")} onChange={(value) => updateProps("afterText", value)} />
              <SelectControl label="Animation" value={String(node.props.animation || "typing")} options={[{ label: "Typing", value: "typing" }, { label: "Fade", value: "fade" }, { label: "Slide", value: "slide" }]} onChange={(value) => updateProps("animation", value)} />
              <TextControl label="Change Interval (ms)" type="number" value={String(node.props.interval || 2400)} onChange={(value) => updateProps("interval", Number(value))} />
            </ControlGroup>
          )}

          {node.type === "share-buttons" && (
            <ControlGroup title="Share Networks" defaultOpen>
              {(["facebook", "x", "linkedin", "whatsapp", "copy"] as const).map((network) => {
                const networks = Array.isArray(node.props.networks) ? node.props.networks as string[] : [];
                return <Field key={network} label={network === "x" ? "X / Twitter" : network[0].toUpperCase() + network.slice(1)}><input type="checkbox" checked={networks.includes(network)} onChange={(event) => updateProps("networks", event.target.checked ? [...networks, network] : networks.filter((item) => item !== network))} /></Field>;
              })}
              <Field label="Show Text Labels"><input type="checkbox" checked={Boolean(node.props.showLabels)} onChange={(event) => updateProps("showLabels", event.target.checked)} /></Field>
              <SelectControl label="Button Shape" value={String(node.props.shape || "circle")} options={["circle", "rounded", "square"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("shape", value)} />
            </ControlGroup>
          )}

          {node.type === "price-table" && (
            <ControlGroup title="Pricing Content" defaultOpen>
              <TextControl label="Plan Title" value={String(node.props.title || "Basic Plan")} onChange={(value) => updateProps("title", value)} />
              <TextControl label="Currency" value={String(node.props.currency || "â‚¹")} onChange={(value) => updateProps("currency", value)} />
              <TextControl label="Price" value={String(node.props.price || "")} onChange={(value) => updateProps("price", value)} />
              <TextControl label="Billing Period" value={String(node.props.period || "month")} onChange={(value) => updateProps("period", value)} />
              <Field label="Features (one per line)"><textarea rows={7} value={Array.isArray(node.props.features) ? (node.props.features as string[]).join("\n") : ""} onChange={(event) => updateProps("features", event.target.value.split("\n").map((value) => value.trim()).filter(Boolean))} style={CONTROL_STYLE} /></Field>
              <TextControl label="Button Text" value={String(node.props.buttonText || "Choose Plan")} onChange={(value) => updateProps("buttonText", value)} />
              <TextControl label="Button URL" value={String(node.props.buttonUrl || "#")} onChange={(value) => updateProps("buttonUrl", value)} />
              <Field label="Featured Plan"><input type="checkbox" checked={Boolean(node.props.featured)} onChange={(event) => updateProps("featured", event.target.checked)} /></Field>
            </ControlGroup>
          )}

          {node.type === "login-form" && (
            <ControlGroup title="Login Form Content" defaultOpen>
              <TextControl label="Username Label" value={String(node.props.usernameLabel || "Username or Email")} onChange={(value) => updateProps("usernameLabel", value)} />
              <TextControl label="Password Label" value={String(node.props.passwordLabel || "Password")} onChange={(value) => updateProps("passwordLabel", value)} />
              <TextControl label="Submit Button Text" value={String(node.props.submitText || "Log In")} onChange={(value) => updateProps("submitText", value)} />
              <Field label="Show Remember Me"><input type="checkbox" checked={node.props.rememberMe !== false} onChange={(event) => updateProps("rememberMe", event.target.checked)} /></Field>
            </ControlGroup>
          )}

          {node.type === "post-excerpt" && <TextControl label="Excerpt Word Count" type="number" value={String(node.props.length || 30)} onChange={(value) => updateProps("length", Math.max(1, Math.min(500, Number(value) || 30)))} />}
          {node.type === "post-title" && <><SelectControl label="HTML Tag" value={String(node.props.htmlTag || "h1")} options={["h1", "h2", "h3", "h4", "h5", "h6"].map((value) => ({ label: value.toUpperCase(), value }))} onChange={(value) => updateProps("htmlTag", value)} /><TextControl label="Fallback Text" value={String(node.props.fallbackText || "Current Post Title")} onChange={(value) => updateProps("fallbackText", value)} /></>}
          {node.type === "post-content" && <p style={{ color: "#64748b", fontSize: 12 }}>Automatically displays the current post content. For security, embedded scripts are removed.</p>}
          {node.type === "featured-image" && <TextControl label="Image Alt Text" value={String(node.props.alt || "")} onChange={(value) => updateProps("alt", value)} />}
          {node.type === "post-info" && <>{(["showDate", "showAuthor", "showCategories", "showComments"] as const).map((key) => <Field key={key} label={`Show ${key.replace("show", "")}`}><input type="checkbox" checked={node.props[key] !== false} onChange={(event) => updateProps(key, event.target.checked)} /></Field>)}<TextControl label="Fallback Text" value={String(node.props.fallbackText || "Post metadata")} onChange={(value) => updateProps("fallbackText", value)} /></>}
          {node.type === "author-box" && <><TextControl label="Author Name" value={String(node.props.authorName || "Author")} onChange={(value) => updateProps("authorName", value)} /><TextControl label="Author Role" value={String(node.props.authorRole || "")} onChange={(value) => updateProps("authorRole", value)} /><Field label="Author Biography (Rich Text)"><BuilderRichTextEditor value={String(node.props.authorBio || "")} onChange={(value) => updateProps("authorBio", value)} height={220} minHeight={180} /></Field><TextControl label="Author Image URL" value={String(node.props.authorImage || "")} onChange={(value) => updateProps("authorImage", value)} /><Field label="Show Image"><input type="checkbox" checked={node.props.showImage !== false} onChange={(event) => updateProps("showImage", event.target.checked)} /></Field><Field label="Show Name"><input type="checkbox" checked={node.props.showName !== false} onChange={(event) => updateProps("showName", event.target.checked)} /></Field><Field label="Show Biography"><input type="checkbox" checked={node.props.showBio !== false} onChange={(event) => updateProps("showBio", event.target.checked)} /></Field></>}
          {node.type === "post-navigation" && <><TextControl label="Previous Label" value={String(node.props.previousText || "Previous Post")} onChange={(value) => updateProps("previousText", value)} /><TextControl label="Next Label" value={String(node.props.nextText || "Next Post")} onChange={(value) => updateProps("nextText", value)} /><Field label="Show Previous"><input type="checkbox" checked={node.props.showPrevious !== false} onChange={(event) => updateProps("showPrevious", event.target.checked)} /></Field><Field label="Show Next"><input type="checkbox" checked={node.props.showNext !== false} onChange={(event) => updateProps("showNext", event.target.checked)} /></Field></>}
          {node.type === "archive-title" && <TextControl label="Title" value={String(node.props.title || "Archive")} onChange={(value) => updateProps("title", value)} />}
          {node.type === "archive-description" && <Field label="Description (Rich Text)"><BuilderRichTextEditor value={String(node.props.description || "")} onChange={(value) => updateProps("description", value)} height={220} minHeight={180} /></Field>}
          {node.type === "pagination" && <><TextControl label="Previous Text" value={String(node.props.previousText || "Previous")} onChange={(value) => updateProps("previousText", value)} /><TextControl label="Next Text" value={String(node.props.nextText || "Next")} onChange={(value) => updateProps("nextText", value)} /><TextControl label="Previous URL" value={String(node.props.previousUrl || "?page=1")} onChange={(value) => updateProps("previousUrl", value)} /><TextControl label="Next URL" value={String(node.props.nextUrl || "?page=2")} onChange={(value) => updateProps("nextUrl", value)} /></>}

          {node.type === "toggle" && (
            <>
              <TextControl label="Title" value={String(node.props.title || "")} onChange={(value) => updateProps("title", value)} />
              <Field label="Content (Rich Text)">
                <BuilderRichTextEditor value={String(node.props.content || "")} onChange={(value) => updateProps("content", value)} height={240} minHeight={190} />
              </Field>
              <Field label="Open by Default">
                <input
                  type="checkbox"
                  checked={Boolean(node.props.open)}
                  onChange={(event) => updateProps("open", event.target.checked)}
                />
              </Field>
            </>
          )}

          {node.type === "menu" && (
            <>
              <ControlGroup title="Menu Settings" defaultOpen>
                <SelectControl
                  label="Select Menu"
                  value={String(node.props.menuId || "")}
                  options={[{ label: "Choose a menu", value: "" }, ...builderMenus.map((menu) => ({ label: menu.name, value: menu.id }))]}
                  onChange={(menuId) => {
                    if (!selectedId) return;
                    const requestId = ++menuRequestId.current;
                    const menu = builderMenus.find((entry) => entry.id === menuId);
                    const saveMenuSelection = async () => {
                      try {
                        let items: BuilderMenuItem[] = [];
                        if (menuId) {
                          const location = menu?.location || "HEADER";
                          const response = await fetch(`/api/public/menus/${location}?menuId=${encodeURIComponent(menuId)}`, { cache: "no-store" });
                          const result = await response.json();
                          if (!response.ok || !result.success) throw new Error(result.message || "Unable to load menu links.");
                          items = normalizePublicMenuItems(result.menu?.items);
                        }
                        if (menuRequestId.current !== requestId) return;
                        commitRoot(updateTree(layout.root, selectedId, (currentNode) => ({
                          ...currentNode,
                          props: { ...currentNode.props, menuId, menuLocation: menu?.location || "HEADER", items },
                        })));
                        setError("");
                      } catch (menuError) {
                        if (menuRequestId.current !== requestId) return;
                        setError(menuError instanceof Error ? menuError.message : "Unable to load menu links.");
                      }
                    };
                    void saveMenuSelection();
                  }}
                />
                <SelectControl label="Menu Layout" value={String(node.props.orientation || "horizontal")} options={[{ label: "Horizontal", value: "horizontal" }, { label: "Vertical", value: "vertical" }]} onChange={(value) => updateProps("orientation", value)} />
                <SelectControl label="Horizontal Menu Position" value={String(deviceProps.alignment || "left")} options={[{ label: "Left", value: "left" }, { label: "Center", value: "center" }, { label: "Right", value: "right" }, { label: "Justified", value: "justify" }]} onChange={(value) => updateResponsiveProp("alignment", value)} />
                <SelectControl label="Dropdown Open As" value={String(node.props.dropdownOpenAs || "hover")} options={[{ label: "Hover", value: "hover" }, { label: "Click", value: "click" }]} onChange={(value) => updateProps("dropdownOpenAs", value)} />
                <Field label="Menu Item Icon (Optional)">
                  <button
                    type="button"
                    style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                    onClick={() => setIconPickerTarget({ kind: "nodeProp", key: "itemIconName", value: String(node.props.itemIconName || "") })}
                  >
                    {(() => {
                      const SelectedIcon = themeIcons[String(node.props.itemIconName || "")];
                      return SelectedIcon ? <SelectedIcon size={16} /> : <Search size={16} />;
                    })()}
                    {String(themeIconLabels[String(node.props.itemIconName || "")] || node.props.itemIconName || "No Icon")}
                  </button>
                </Field>
                <Field label="Submenu Indicator Icon">
                  <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8 }}>
                    <button
                      type="button"
                      style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                      disabled={node.props.submenuIndicator === "none" || node.props.submenuIndicator === ""}
                      onClick={() => setIconPickerTarget({ kind: "nodeProp", key: "submenuIndicator", value: String(node.props.submenuIndicator ?? "ChevronDown") })}
                    >
                      {(() => {
                        const iconName = typeof node.props.submenuIndicator === "string" ? node.props.submenuIndicator : "ChevronDown";
                        const SelectedIcon = iconName ? themeIcons[iconName] : null;
                        return SelectedIcon ? <SelectedIcon size={16} /> : <Search size={16} />;
                      })()}
                      {node.props.submenuIndicator === "none" || node.props.submenuIndicator === "" ? "No Icon" : String(themeIconLabels[String(node.props.submenuIndicator || "ChevronDown")] || node.props.submenuIndicator || "ChevronDown")}
                    </button>
                    <button
                      type="button"
                      style={BUTTON_STYLE}
                      onClick={() => updateProps("submenuIndicator", node.props.submenuIndicator === "none" || node.props.submenuIndicator === "" ? "ChevronDown" : "none")}
                    >
                      {node.props.submenuIndicator === "none" || node.props.submenuIndicator === "" ? "Show" : "Hide"}
                    </button>
                  </div>
                </Field>
                <SelectControl label="Responsive Breakpoint" value={String(node.props.mobileBreakpoint || 1024)} options={[{ label: "Mobile (767px)", value: "767" }, { label: "Tablet (1024px)", value: "1024" }]} onChange={(value) => updateProps("mobileBreakpoint", Number(value))} />
                <Field label="Enable One Page Menu"><input type="checkbox" checked={Boolean(node.props.onePage)} onChange={(event) => updateProps("onePage", event.target.checked)} /></Field>
                <Field label="Enable Mobile Menu"><input type="checkbox" checked={node.props.mobileToggle !== false} onChange={(event) => updateProps("mobileToggle", event.target.checked)} /></Field>
              </ControlGroup>

              <ControlGroup title="Mobile Menu Settings" defaultOpen={false}>
                {node.props.mobileLogo ? (
                  <div style={{ border: "1px solid #dbe3ed", borderRadius: 8, padding: 8, marginBottom: 10 }}>
                    <img src={safeMediaUrl(String(node.props.mobileLogo))} alt={String(node.props.mobileLogoAlt || "Mobile menu logo")} style={{ display: "block", width: "100%", maxWidth: 180, maxHeight: 70, objectFit: "contain" }} />
                    <button type="button" style={{ ...BUTTON_STYLE, marginTop: 8, color: "#b42318" }} onClick={() => clearProps("mobileLogo", "mobileLogoMediaId")}>Remove Mobile Logo</button>
                  </div>
                ) : null}
                <Field label="Mobile Menu Logo">
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <button type="button" style={BUTTON_STYLE} onClick={() => void openMediaLibrary("menuMobileLogo")}><ImageIcon size={14} /> Media Library</button>
                    <button type="button" style={BUTTON_STYLE} onClick={() => openImageUpload("menuMobileLogo")}><Upload size={14} /> Upload Image</button>
                  </div>
                </Field>
                <TextControl label="Logo Alt Text" value={String(node.props.mobileLogoAlt || "Mobile menu logo")} onChange={(value) => updateProps("mobileLogoAlt", value)} />
                <SelectControl label="Menu Link" value={String(node.props.mobileLogoLinkType || "homepage")} options={[{ label: "Default (Home)", value: "homepage" }, { label: "Current Page", value: "current-page" }, { label: "Custom Link", value: "custom" }]} onChange={(value) => updateProps("mobileLogoLinkType", value)} />
                {node.props.mobileLogoLinkType === "custom" ? <TextControl label="Custom Menu Link" value={String(node.props.mobileLogoLink || "/")} onChange={(value) => updateProps("mobileLogoLink", value)} list="builder-link-targets" onFocus={() => void loadLinkSuggestions()} /> : null}
                <Field label="Hamburger / Open Icon">
                  <button
                    type="button"
                    style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                    onClick={() => setIconPickerTarget({ kind: "nodeProp", key: "openIcon", value: String(node.props.openIcon ?? "Menu") })}
                  >
                    {(() => {
                      const iconName = String(node.props.openIcon ?? "Menu");
                      const SelectedIcon = iconName ? themeIcons[iconName] : null;
                      return SelectedIcon ? <SelectedIcon size={18} /> : <Search size={18} />;
                    })()}
                    {String(themeIconLabels[String(node.props.openIcon ?? "Menu")] || node.props.openIcon || "No Icon")}
                  </button>
                </Field>
                <Field label="Close Icon">
                  <button
                    type="button"
                    style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                    onClick={() => setIconPickerTarget({ kind: "nodeProp", key: "closeIcon", value: String(node.props.closeIcon ?? "X") })}
                  >
                    {(() => {
                      const iconName = String(node.props.closeIcon ?? "X");
                      const SelectedIcon = iconName ? themeIcons[iconName] : null;
                      return SelectedIcon ? <SelectedIcon size={18} /> : <Search size={18} />;
                    })()}
                    {String(themeIconLabels[String(node.props.closeIcon ?? "X")] || node.props.closeIcon || "No Icon")}
                  </button>
                </Field>
                <SelectControl label="Submenu Click Area" value={String(node.props.submenuClickArea || "icon")} options={[{ label: "Icon Only", value: "icon" }, { label: "Full Menu Text", value: "full" }]} onChange={(value) => updateProps("submenuClickArea", value)} />
                <Field label="Close Menu on Anchor Click"><input type="checkbox" checked={node.props.closeOnAnchorClick !== false} onChange={(event) => updateProps("closeOnAnchorClick", event.target.checked)} /></Field>
                <SelectControl label="Mobile Menu Layout" value={String(node.props.mobileLayout || "slide-in")} options={[{ label: "Dropdown", value: "dropdown" }, { label: "Slide In", value: "slide-in" }, { label: "Full Screen", value: "fullscreen" }, { label: "Off Canvas", value: "off-canvas" }]} onChange={(value) => updateProps("mobileLayout", value)} />
                <SelectControl label="Mobile Menu Position" value={String(node.props.mobilePosition || "right")} options={[{ label: "Left", value: "left" }, { label: "Right", value: "right" }]} onChange={(value) => updateProps("mobilePosition", value)} />
                <UnitControl label="Mobile Menu Width" value={String(deviceProps.mobileWidth || "320px")} onChange={(value) => updateResponsiveProp("mobileWidth", value)} />
                <UnitControl label="Mobile Icon Size" value={String(deviceProps.mobileIconSize || "24px")} onChange={(value) => updateResponsiveProp("mobileIconSize", value)} allowAuto={false} />
              </ControlGroup>
              <p style={{ color: "#64748b", fontSize: 12, margin: "8px 0 0" }}>Menu pages and Custom Links are managed under Admin â†’ Menus. Select that menu above to load its saved structure.</p>
            </>
          )}

          {node.type === "site-logo" && (
            <>
              {typeof (node.props.src || node.props.image) === "string" &&
              (node.props.src || node.props.image) ? (
                <img
                  src={safeMediaUrl(
                    String(node.props.src || node.props.image),
                  )}
                  alt={String(node.props.alt || "")}
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: 120,
                    objectFit: "contain",
                    marginBottom: 10,
                    border: "1px solid #e2e8f0",
                  }}
                />
              ) : null}
              <button
                type="button"
                style={{
                  ...BUTTON_STYLE,
                  width: "100%",
                }}
                onClick={() => void openMediaLibrary("widget")}
              >
                <ImageIcon size={15} />
                Choose Logo
              </button>

              {node.props.src || node.props.image ? (
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%", marginTop: 6, color: "#b42318" }}
                  onClick={() => clearProps("src", "image", "mediaId")}
                >
                  <X size={15} /> Remove Logo Image
                </button>
              ) : null}

              <TextControl
                label="Alt Text"
                value={String(node.props.alt || "")}
                onChange={(value) => updateProps("alt", value)}
              />

              <TextControl
                label="Logo Link"
                value={String(node.props.link || "/")}
                onChange={(value) => updateProps("link", value)}
                list="builder-link-targets"
                onFocus={() => void loadLinkSuggestions()}
              />
            </>
          )}

          {node.type === "spacer" && (
            <UnitControl
              label="Spacer Height"
              value={String(deviceProps.height || "40px")}
              onChange={(value) => updateResponsiveProp("height", value)}
            />
          )}

          {node.type === "divider" && (
            <>
              <SelectControl
                label="Style"
                value={String(node.props.style || "solid")}
                options={["solid", "double", "dotted", "dashed"].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }))}
                onChange={(value) => updateProps("style", value)}
              />
              <UnitControl
                label="Width"
                value={String(deviceProps.width || "100%")}
                onChange={(value) => updateResponsiveProp("width", value)}
                allowAuto={false}
              />
              <SegmentedControl
                label="Alignment"
                value={String(deviceProps.align || "center")}
                options={[
                  { label: "", value: "left", title: "Left", icon: "AlignLeft" },
                  { label: "", value: "center", title: "Center", icon: "AlignCenter" },
                  { label: "", value: "right", title: "Right", icon: "AlignRight" },
                ]}
                onChange={(value) => updateResponsiveProp("align", value)}
              />
              <SegmentedControl
                label="Add Element"
                value={String(node.props.look || "line")}
                options={[
                  { label: "", value: "line", title: "None", icon: "Ban" },
                  { label: "", value: "line_text", title: "Text", icon: "Type" },
                  { label: "", value: "line_icon", title: "Icon", icon: "Star" },
                ]}
                onChange={(value) => updateProps("look", value)}
              />
              {node.props.look === "line_text" ? (
                <>
                  <TextControl label="Text" value={String(node.props.text || "Divider")} onChange={(value) => updateProps("text", value)} />
                  <SelectControl label="HTML Tag" value={String(node.props.htmlTag || "span")} options={["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"].map((value) => ({ label: value.toUpperCase(), value }))} onChange={(value) => updateProps("htmlTag", value)} />
                </>
              ) : null}
              {node.props.look === "line_icon" ? (
                <Field label="Icon">
                  <button
                    type="button"
                    style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                    onClick={() => setIconPickerTarget({ kind: "nodeProp", key: "iconName", value: String(node.props.iconName || "Star") })}
                  >
                    {(() => {
                      const IconPreview = themeIcons[String(node.props.iconName || "Star")];
                      return IconPreview ? createElement(IconPreview, { size: 16 }) : <X size={16} />;
                    })()}
                    {String(themeIconLabels[String(node.props.iconName || "Star")] || node.props.iconName || "Star")}
                  </button>
                </Field>
              ) : null}
            </>
          )}

          {node.type === "icon" && (
            <>
              <Field label="Icon Library">
                <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => setIconPickerTarget({ kind: "widget", value: String(node.props.iconName || "") })}>
                  {(() => { const SelectedIcon = themeIcons[String(node.props.iconName || "")]; return SelectedIcon ? <SelectedIcon size={16} /> : <Search size={16} />; })()}
                  {String(themeIconLabels[String(node.props.iconName || "")] || node.props.iconName || "No Icon â€” choose icon")}
                </button>
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 10 }}>
                <button type="button" style={BUTTON_STYLE} onClick={() => void openMediaLibrary("widgetIcon")}><ImageIcon size={14} /> Media Library</button>
                <button type="button" style={BUTTON_STYLE} onClick={() => openImageUpload("widgetIcon")}><Upload size={14} /> Upload image</button>
              </div>
              {node.props.iconImage ? <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}><img src={safeMediaUrl(String(node.props.iconImage))} alt="" style={{ width: 42, height: 42, objectFit: "contain" }} /><button type="button" style={BUTTON_STYLE} onClick={() => clearProps("iconImage", "iconImageId")}>Remove image</button></div> : null}
              <TextControl
                label="Icon Symbol"
                value={String(node.props.symbol ?? "â˜…")}
                onChange={(value) => updateProps("symbol", value)}
              />

              <UnitControl
                label="Icon Size"
                value={String(deviceProps.size || "24px")}
                onChange={(value) => updateResponsiveProp("size", value)}
                allowAuto={false}
              />
              <TextControl
                label="Link URL"
                value={String(node.props.link || node.props.url || "")}
                onChange={(value) => updateProps("link", value)}
                placeholder="https://example.com or /page/"
              />
              <SelectControl
                label="Open Link In"
                value={String(node.props.linkTarget || "_self")}
                options={[{ label: "Same Window", value: "_self" }, { label: "New Window", value: "_blank" }]}
                onChange={(value) => updateProps("linkTarget", value)}
              />
            </>
          )}

          {node.type === "icon-list" ? (
            <ControlGroup title="Layout" defaultOpen>
              <SegmentedControl label="List Layout" value={String(deviceProps.layout || "list")} options={[{ label: "", value: "list", title: "Vertical List", icon: "List" }, { label: "", value: "inline", title: "Inline", icon: "Rows3" }, { label: "", value: "grid", title: "Grid", icon: "Grid3X3" }]} onChange={(value) => updateResponsiveProp("layout", value)} />
              {deviceProps.layout === "grid" ? <TextControl label="Columns" type="number" value={String(deviceProps.columns || 2)} onChange={(value) => updateResponsiveProp("columns", Math.max(1, Math.min(6, Number(value) || 1)))} /> : null}
            </ControlGroup>
          ) : null}

          {(node.type === "accordion" || node.type === "tabs" || node.type === "social-icons" || node.type === "icon-list" || node.type === "price-list") && (
            <ControlGroup title="Items" defaultOpen>
              {repeaterItems.map((entry, index) => (
                <details className={node.type === "icon-list" ? styles.iconListRepeaterItem : undefined} key={String(entry.id || index)} name={`connect-builder-repeater-${node.id}`} open={index === 0} style={{ border: "1px solid #dbe3ed", borderRadius: 6, marginBottom: 8, background: "#fff" }}>
                  <summary className={node.type === "icon-list" ? styles.iconListRepeaterSummary : undefined} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 12px", cursor: "pointer", listStyle: "none", fontWeight: 700, color: "#334155" }}>
                    <strong style={{ fontSize: 12 }}>{node.type === "social-icons" ? String(entry.label || entry.name || `Social icon ${index + 1}`) : node.type === "icon-list" ? String(entry.text || entry.label || `List item ${index + 1}`) : String(entry.title || entry.label || `Item ${index + 1}`)}</strong>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <button type="button" aria-label="Duplicate item" title="Duplicate item" style={BUTTON_STYLE} onClick={(event) => { event.preventDefault(); event.stopPropagation(); duplicateRepeaterItem(index); }}><Copy size={14} /></button>
                      <button type="button" aria-label="Remove item" title="Delete item" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={(event) => { event.preventDefault(); event.stopPropagation(); removeRepeaterItem(index); }}><Trash2 size={14} /></button>
                    </div>
                  </summary>
                  <div style={{ padding: 10, borderTop: "1px solid #e2e8f0" }}>
                  {node.type === "social-icons" ? (
                    <>
                      <Field label="Social / Brand Icon (Optional)">
                        <button
                          type="button"
                          style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                          onClick={() => setIconPickerTarget({ kind: "repeaterItem", index, key: "icons", value: String(entry.iconName || "") })}
                        >
                          {(() => {
                            const SelectedIcon = themeIcons[String(entry.iconName || "")];
                            return SelectedIcon ? <SelectedIcon size={18} /> : <Search size={18} />;
                          })()}
                          {String(themeIconLabels[String(entry.iconName || "")] || entry.iconName || "Choose social / brand icon")}
                        </button>
                      </Field>
                      <TextControl label="Label / Network" value={String(entry.label || entry.name || "")} onChange={(value) => updateRepeaterItem(index, { label: value, name: value })} />
                      <TextControl label="URL" value={String(entry.url || "")} onChange={(value) => updateRepeaterItem(index, { url: value })} placeholder="https://..." />
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}><button type="button" style={BUTTON_STYLE} onClick={() => void openMediaLibrary("repeaterIcon", index)}><ImageIcon size={14} /> Media Library</button><button type="button" style={BUTTON_STYLE} onClick={() => openImageUpload("repeaterIcon", index)}><Upload size={14} /> Upload</button></div>
                      {entry.iconImage ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
                          <img src={safeMediaUrl(String(entry.iconImage))} alt="" style={{ width: 36, height: 36, objectFit: "contain" }} />
                          <button type="button" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={() => updateRepeaterItem(index, { iconImage: "", iconMediaId: "" })}>Remove Icon Image</button>
                        </div>
                      ) : null}
                    </>
                  ) : node.type === "icon-list" ? (
                    <>
                      <TextControl
                        label="Text"
                        value={String(entry.text || entry.label || "")}
                        onChange={(value) => updateRepeaterItem(index, { text: value })}
                        placeholder="Enter list item text"
                      />
                      <Field label="Icon">
                        <button
                          type="button"
                          className={styles.iconListPicker}
                          aria-label="Choose list item icon"
                          title="Choose Icon"
                          onClick={() => setIconPickerTarget({ kind: "repeaterItem", index, key: "items", value: String(entry.iconName || "Check") })}
                        >
                          {entry.iconImage ? (
                            <img src={safeMediaUrl(String(entry.iconImage))} alt="" style={{ maxWidth: 44, maxHeight: 44, objectFit: "contain" }} />
                          ) : (() => {
                            const iconName = typeof entry.iconName === "string" ? entry.iconName : "";
                            const IconPreview = iconName ? themeIcons[iconName] : null;
                            return IconPreview ? <IconPreview size={30} color={String(node.props.iconColor || "#3984e8")} /> : <span className={styles.iconListPickerPlus}><Plus size={20} /></span>;
                          })()}
                        </button>
                        <div className={styles.iconListMediaActions}>
                          <button type="button" style={BUTTON_STYLE} onClick={() => setIconPickerTarget({ kind: "repeaterItem", index, key: "items", value: String(entry.iconName || "Check") })}>Choose Icon</button>
                          <button type="button" style={BUTTON_STYLE} onClick={() => void openMediaLibrary("repeaterIcon", index)}><ImageIcon size={14} /> Media Library</button>
                          <button type="button" style={BUTTON_STYLE} onClick={() => openImageUpload("repeaterIcon", index)}><Upload size={14} /> Upload</button>
                          {entry.iconImage ? <button type="button" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={() => updateRepeaterItem(index, { iconImage: "", iconMediaId: "" })}>Remove Image</button> : null}
                        </div>
                      </Field>
                      <Field label="Link">
                        <div className={styles.iconListLinkRow}>
                          <input
                            type="text"
                            value={String(entry.url || "")}
                            onChange={(event) => updateRepeaterItem(index, { url: event.target.value, linkType: "normal" })}
                            placeholder="Type or paste your URL"
                            list="builder-link-targets"
                            onFocus={() => void loadLinkSuggestions()}
                            style={CONTROL_STYLE}
                          />
                          <details className={styles.iconListLinkSettings}>
                            <summary aria-label="Link settings" title="Link settings"><Settings2 size={16} /></summary>
                            <div className={styles.iconListLinkPopover}>
                              <SelectControl label="Link Type" value={String(entry.linkType || "normal")} options={[{ label: "Custom Link", value: "normal" }, { label: "Dynamic Link", value: "dynamic" }]} onChange={(value) => updateRepeaterItem(index, { linkType: value })} />
                              {entry.linkType === "dynamic" ? (
                                <SelectControl label="Dynamic Link" value={String(entry.dynamicLink || "current-page")} options={[{ label: "Current Page", value: "current-page" }, { label: "Homepage", value: "homepage" }]} onChange={(value) => updateRepeaterItem(index, { dynamicLink: value })} />
                              ) : (
                                <SelectControl label="Open Link In" value={String(entry.linkTarget || "_self")} options={[{ label: "Same Window", value: "_self" }, { label: "New Window", value: "_blank" }]} onChange={(value) => updateRepeaterItem(index, { linkTarget: value })} />
                              )}
                            </div>
                          </details>
                        </div>
                        {entry.linkType === "dynamic" ? <p style={{ margin: "6px 0 0", fontSize: 11, color: "#64748b" }}>Dynamic: {String(entry.dynamicLink || "current-page")}</p> : null}
                      </Field>
                    </>
                  ) : node.type === "price-list" ? (
                    <><TextControl label="Title" value={String(entry.title || "")} onChange={(value) => updateRepeaterItem(index, { title: value })} /><TextControl label="Price" value={String(entry.price || "")} onChange={(value) => updateRepeaterItem(index, { price: value })} /><Field label="Description (Rich Text)"><BuilderRichTextEditor value={String(entry.description || "")} onChange={(value) => updateRepeaterItem(index, { description: value })} height={200} minHeight={160} /></Field></>
                  ) : (
                    <>
                      <Field label="Item Icon (Optional)">
                        <button
                          type="button"
                          style={{ ...BUTTON_STYLE, width: "100%", justifyContent: "flex-start" }}
                          onClick={() => setIconPickerTarget({ kind: "repeaterItem", index, key: repeaterKey as "items" | "tabs", value: String(entry.iconName || "") })}
                        >
                          {(() => {
                            const ItemIcon = themeIcons[String(entry.iconName || "")];
                            return ItemIcon ? <ItemIcon size={17} /> : <Search size={17} />;
                          })()}
                          {String(themeIconLabels[String(entry.iconName || "")] || entry.iconName || "Choose icon")}
                        </button>
                      </Field>
                      <TextControl label="Title" value={String(entry.title || "")} onChange={(value) => updateRepeaterItem(index, { title: value })} />
                      <Field label="Content (Rich Text)"><BuilderRichTextEditor value={String(entry.content || "")} onChange={(value) => updateRepeaterItem(index, { content: value })} height={220} minHeight={180} /></Field>
                    </>
                  )}
                  </div>
                </details>
              ))}
              <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={addRepeaterItem}><Plus size={15} /> Add Item</button>
              {node.type === "social-icons" ? <><UnitControl label="Icon Size" value={String(deviceProps.iconSize || "22px")} onChange={(value) => updateResponsiveProp("iconSize", value)} allowAuto={false} /><UnitControl label="Button Size" value={String(deviceProps.buttonSize || "40px")} onChange={(value) => updateResponsiveProp("buttonSize", value)} allowAuto={false} /><SelectControl label="Shape" value={String(deviceProps.shape || "circle")} options={["circle", "rounded", "square"].map((value) => ({ label: value, value }))} onChange={(value) => updateResponsiveProp("shape", value)} /></> : null}
            </ControlGroup>
          )}

          {(node.type === "posts" || node.type === "loop-grid" || node.type === "loop-carousel" || node.type === "post-tabs") && (
            <ControlGroup title="Query & Content" defaultOpen>
              <TextControl label="Post Type Slug (post = regular posts)" value={String(node.props.postType || "post")} onChange={(value) => updateProps("postType", value.trim())} />
              <TextControl label="Number of Posts per Tab / Grid" type="number" value={String(node.props.count || 6)} onChange={(value) => updateProps("count", Math.max(1, Math.min(24, Number(value) || 1)))} />
              <SelectControl label="Order By" value={String(node.props.orderBy || "date")} options={[{ label: "Published Date", value: "date" }, { label: "Created Date", value: "created" }, { label: "Title", value: "title" }]} onChange={(value) => updateProps("orderBy", value)} />
              <SelectControl label="Order" value={String(node.props.order || "desc")} options={[{ label: "Newest / Descending", value: "desc" }, { label: "Oldest / Ascending", value: "asc" }]} onChange={(value) => updateProps("order", value)} />
              {node.type !== "post-tabs" ? <TextControl label="Category Slug" value={String(node.props.category || "")} onChange={(value) => updateProps("category", value)} /> : null}
              {(["showImage", "showTitle", "showExcerpt", "showDate", "showReadMore"] as const).map((key) => <Field key={key} label={key.replace(/^show/, "Show ")}><input type="checkbox" checked={node.props[key] !== false} onChange={(event) => updateProps(key, event.target.checked)} /></Field>)}
              <TextControl label="Read More Text" value={String(node.props.readMoreText || "Read More")} onChange={(value) => updateProps("readMoreText", value)} />
              {node.type === "post-tabs" ? <>
                <strong style={{ display: "block", margin: "12px 0 6px" }}>Post Tabs</strong>
                {(Array.isArray(node.props.tabs) ? node.props.tabs as Array<Record<string, unknown>> : []).map((tab, index) => <details key={String(tab.id || index)} name={`connect-builder-post-tabs-${node.id}`} open={index === 0} style={{ border: "1px solid #dbe3ed", borderRadius: 8, marginBottom: 8, background: "#fff" }}><summary style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 12px", cursor: "pointer", listStyle: "none", fontWeight: 700 }}><span>{String(tab.title || `Tab ${index + 1}`)}</span><span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><button type="button" aria-label="Duplicate post tab" style={BUTTON_STYLE} onClick={(event) => { event.preventDefault(); event.stopPropagation(); const all = [...(node.props.tabs as Array<Record<string, unknown>> || [])]; const copy = { ...all[index], id: `post-tab-${Date.now()}-copy` }; all.splice(index + 1, 0, copy); updateProps("tabs", all); }}><Copy size={14} /></button><button type="button" aria-label="Delete post tab" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={(event) => { event.preventDefault(); event.stopPropagation(); updateProps("tabs", (node.props.tabs as unknown[] || []).filter((_, i) => i !== index)); }}><Trash2 size={14} /></button></span></summary><div style={{ padding: 10, borderTop: "1px solid #e2e8f0" }}><TextControl label="Tab Title" value={String(tab.title || "")} onChange={(value) => { const all = [...(node.props.tabs as Array<Record<string, unknown>> || [])]; all[index] = { ...all[index], title: value }; updateProps("tabs", all); }} /><TextControl label="Category Slug" value={String(tab.categorySlug || "")} onChange={(value) => { const all = [...(node.props.tabs as Array<Record<string, unknown>> || [])]; all[index] = { ...all[index], categorySlug: value }; updateProps("tabs", all); }} /></div></details>)}
                <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => updateProps("tabs", [...(Array.isArray(node.props.tabs) ? node.props.tabs : []), { id: `post-tab-${Date.now()}`, title: "New Tab", categorySlug: "" }])}><Plus size={14} /> Add Post Tab</button>
              </> : null}
            </ControlGroup>
          )}

          {node.type === "google-maps" && (
            <>
              <TextControl
                label="Map Address"
                value={String(node.props.address || "")}
                onChange={(value) => updateProps("address", value)}
              />

              <TextControl
                label="Zoom"
                value={String(node.props.zoom || 14)}
                onChange={(value) => updateProps("zoom", Number(value))}
                type="number"
              />
            </>
          )}
        </ControlGroup>

        {node.type === "slides" ? (
          <ControlGroup title="Banner Slider">
            <Field label="Autoplay">
              <input
                type="checkbox"
                checked={node.props.autoplay !== false}
                onChange={(event) => updateProps("autoplay", event.target.checked)}
              />
            </Field>
            <TextControl
              label="Autoplay Delay (ms)"
              type="number"
              value={String(node.props.autoplayDelay || 5000)}
              onChange={(value) => updateProps("autoplayDelay", Math.max(1000, Number(value) || 5000))}
            />
            <SelectControl
              label="Transition"
              value={String(node.props.transition || "slide")}
              options={[
                { label: "Slide", value: "slide" },
                { label: "Fade", value: "fade" },
              ]}
              onChange={(value) => updateProps("transition", value)}
            />
            <Field label="Navigation Arrows">
              <input
                type="checkbox"
                checked={node.props.navigation !== false}
                onChange={(event) => updateProps("navigation", event.target.checked)}
              />
            </Field>
            <Field label="Pagination Dots">
              <input
                type="checkbox"
                checked={node.props.pagination !== false}
                onChange={(event) => updateProps("pagination", event.target.checked)}
              />
            </Field>

            {slideEntries.map((slide, slideIndex) => {
              const buttons = slideButtonList(slide);
              const selectedImage = String(slide.backgroundImage || slide.image || "");
              return (
                <details
                  key={String(slide.id || slideIndex)}
                  name={`connect-builder-slides-${node.id}`}
                  open={slideIndex === 0}
                  style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10, marginTop: 10 }}
                >
                  <summary style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, cursor: "pointer", fontWeight: 700, listStyle: "none" }}>
                    <span>Slide {slideIndex + 1}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <button type="button" aria-label="Duplicate slide" title="Duplicate slide" style={BUTTON_STYLE} onClick={(event) => { event.preventDefault(); event.stopPropagation(); const copy = { ...slide, id: `${String(slide.id || `slide-${slideIndex + 1}`)}-copy-${Date.now()}` }; updateProps("slides", [...slideEntries.slice(0, slideIndex + 1), copy, ...slideEntries.slice(slideIndex + 1)]); }}><Copy size={14} /></button>
                      <button type="button" aria-label="Delete slide" title="Delete slide" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={(event) => { event.preventDefault(); event.stopPropagation(); removeSlide(slideIndex); }}><Trash2 size={14} /></button>
                    </span>
                  </summary>
                  <div style={{ paddingTop: 10 }}>
                    <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                      <button
                        type="button"
                        style={BUTTON_STYLE}
                        disabled={slideIndex === 0}
                        onClick={() => moveSlide(slideIndex, -1)}
                      >
                        â†‘ Move Up
                      </button>
                      <button
                        type="button"
                        style={BUTTON_STYLE}
                        disabled={slideIndex === slideEntries.length - 1}
                        onClick={() => moveSlide(slideIndex, 1)}
                      >
                        â†“ Move Down
                      </button>
                    </div>
                    <TextControl
                      label="Heading"
                      value={String(slide.heading || "")}
                      onChange={(value) => updateSlide(slideIndex, "heading", value)}
                    />
                    <Field label="Rich Text">
                      <BuilderRichTextEditor
                        key={`${node.id}-${slideIndex}-rich-text`}
                        value={String(slide.description || slide.content || "")}
                        onChange={(value) => updateSlide(slideIndex, "description", value)}
                        height={220}
                        minHeight={180}
                      />
                    </Field>

                    <Field label="Background Image">
                      {selectedImage ? (
                        <img
                          src={safeMediaUrl(selectedImage)}
                          alt=""
                          style={{ width: "100%", maxHeight: 120, objectFit: "cover", display: "block", marginBottom: 8 }}
                        />
                      ) : null}
                      <button
                        type="button"
                        style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 6 }}
                        onClick={() => void openMediaLibrary("slideBackground", slideIndex)}
                      >
                        <ImageIcon size={15} /> Choose Background Image
                      </button>
                      <button
                        type="button"
                        style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 6 }}
                        onClick={() => openImageUpload("slideBackground", slideIndex)}
                      >
                        <Upload size={15} /> Upload Background Image
                      </button>
                      {selectedImage ? (
                        <button
                          type="button"
                          style={{ ...BUTTON_STYLE, width: "100%" }}
                          onClick={() => {
                            updateSlideFields(slideIndex, {
                              backgroundImage: "",
                              image: "",
                              backgroundMediaId: "",
                            });
                          }}
                        >
                          <X size={15} /> Remove Background Image
                        </button>
                      ) : null}
                    </Field>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      <ColorControl
                        label="Background Color"
                        value={String(slide.backgroundColor || "#0c2f55")}
                        onChange={(value) => updateSlide(slideIndex, "backgroundColor", value)}
                      />
                      <ColorControl
                        label="Heading Color"
                        value={String(slide.headingColor || "#ffffff")}
                        onChange={(value) => updateSlide(slideIndex, "headingColor", value)}
                      />
                      <ColorControl
                        label="Text Color"
                        value={String(slide.textColor || "#ffffff")}
                        onChange={(value) => updateSlide(slideIndex, "textColor", value)}
                      />
                      <ColorControl
                        label="Overlay Color"
                        value={String(slide.overlayColor || "#000000")}
                        onChange={(value) => updateSlide(slideIndex, "overlayColor", value)}
                      />
                    </div>
                    <TextControl
                      label="Overlay Opacity (0â€“1)"
                      type="number"
                      value={String(slide.overlayOpacity ?? 0)}
                      onChange={(value) => updateSlide(slideIndex, "overlayOpacity", Math.max(0, Math.min(1, Number(value) || 0)))}
                    />
                    <SelectControl
                      label="Canvas Image Effect"
                      value={String(slide.imageEffect || node.props.imageEffect || "none")}
                      options={[
                        { label: "None", value: "none" },
                        { label: "Ken Burns Zoom", value: "zoom" },
                        { label: "Pan", value: "pan" },
                      ]}
                      onChange={(value) => updateSlide(slideIndex, "imageEffect", value)}
                    />
                    <SelectControl
                      label="Button Count"
                      value={String(buttons.length)}
                      options={[
                        { label: "2 Buttons", value: "2" },
                        { label: "3 Buttons", value: "3" },
                      ]}
                      onChange={(value) => {
                        const count = Number(value);
                        const next = buttons.slice(0, count);
                        while (next.length < count) {
                          next.push({
                            text: `Button ${next.length + 1}`,
                            url: "",
                            width: "fit-content",
                          });
                        }
                        updateSlide(slideIndex, "buttons", next);
                      }}
                    />
                    {buttons.map((button, buttonIndex) => (
                      <details
                        key={`${slideIndex}-${buttonIndex}`}
                        name={`connect-builder-slide-buttons-${node.id}-${slideIndex}`}
                        style={{ borderTop: "1px solid #e2e8f0", paddingTop: 8, marginTop: 8 }}
                      >
                        <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                          Button {buttonIndex + 1}
                        </summary>
                        <div style={{ paddingTop: 8 }}>
                          <TextControl
                            label="Button Text"
                            value={String(button.text || "")}
                            onChange={(value) => updateSlideButton(slideIndex, buttonIndex, "text", value)}
                          />
                          <button
                            type="button"
                            style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 8 }}
                            onClick={() =>
                              setIconPickerTarget({
                                kind: "slideButton",
                                slideIndex,
                                buttonIndex,
                                value: String(button.iconName || ""),
                              })
                            }
                          >
                            {String(button.iconName || "No Icon â€” choose icon")}
                          </button>
                          <SelectControl
                            label="Link Type"
                            value={String(button.linkType || "normal")}
                            options={[
                              { label: "Normal Link", value: "normal" },
                              { label: "Dynamic Link", value: "dynamic" },
                            ]}
                            onChange={(value) => updateSlideButton(slideIndex, buttonIndex, "linkType", value)}
                          />
                          {button.linkType === "dynamic" ? (
                            <SelectControl
                              label="Dynamic Link"
                              value={String(button.dynamicLink || "current-page")}
                              options={[
                                { label: "Current Page", value: "current-page" },
                                { label: "Homepage", value: "homepage" },
                              ]}
                              onChange={(value) => updateSlideButton(slideIndex, buttonIndex, "dynamicLink", value)}
                            />
                          ) : (
                            <TextControl
                              label="Link URL"
                              value={String(button.url || "")}
                              onChange={(value) => updateSlideButton(slideIndex, buttonIndex, "url", value)}
                              list="builder-link-targets"
                              onFocus={() => void loadLinkSuggestions()}
                            />
                          )}
                          <SelectControl
                            label="Link Target"
                            value={String(button.target || "_self")}
                            options={[
                              { label: "Same Window", value: "_self" },
                              { label: "New Window", value: "_blank" },
                            ]}
                            onChange={(value) => updateSlideButton(slideIndex, buttonIndex, "target", value)}
                          />
                          <SelectControl
                            label="Button Width"
                            value={
                              button.width === "fit-content" || button.width === "100%"
                                ? String(button.width)
                                : "custom"
                            }
                            options={[
                              { label: "Auto", value: "fit-content" },
                              { label: "Full Width", value: "100%" },
                              { label: "Custom", value: "custom" },
                            ]}
                            onChange={(value) =>
                              updateSlideButton(
                                slideIndex,
                                buttonIndex,
                                "width",
                                value === "custom" ? String(button.width || "240px") : value,
                              )
                            }
                          />
                          <UnitControl
                            label="Custom Width"
                            value={String(button.width || "240px")}
                            onChange={(value) => updateSlideButton(slideIndex, buttonIndex, "width", value)}
                          />
                          {renderSpecialStateControl("sliderButtons", false)}
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                            <ColorControl
                              label="Button Background"
                              value={String(getSpecialStyleState("sliderButtons") === "hover" ? button.hoverBackgroundColor || "#164a7e" : button.backgroundColor || "#0c2f55")}
                              onChange={(value) => updateSlideButton(slideIndex, buttonIndex, getSpecialStyleState("sliderButtons") === "hover" ? "hoverBackgroundColor" : "backgroundColor", value)}
                            />
                            <ColorControl
                              label="Button Text Color"
                              value={String(getSpecialStyleState("sliderButtons") === "hover" ? button.hoverTextColor || "#ffffff" : button.textColor || "#ffffff")}
                              onChange={(value) => updateSlideButton(slideIndex, buttonIndex, getSpecialStyleState("sliderButtons") === "hover" ? "hoverTextColor" : "textColor", value)}
                            />
                          </div>
                          <Field label="Button Icon Image">
                            {button.iconImage ? (
                              <img
                                src={safeMediaUrl(String(button.iconImage))}
                                alt=""
                                style={{ maxWidth: 40, maxHeight: 40, display: "block", marginBottom: 6 }}
                              />
                            ) : null}
                            <button
                              type="button"
                              style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 6 }}
                              onClick={() => void openMediaLibrary("slideButtonIcon", slideIndex, buttonIndex)}
                            >
                              <ImageIcon size={15} /> Choose Icon Image
                            </button>
                            <button
                              type="button"
                              style={{ ...BUTTON_STYLE, width: "100%" }}
                              onClick={() => openImageUpload("slideButtonIcon", slideIndex, buttonIndex)}
                            >
                              <Upload size={15} /> Upload Icon Image
                            </button>
                            {button.iconImage ? (
                              <button
                                type="button"
                                style={{ ...BUTTON_STYLE, width: "100%", marginTop: 6 }}
                                onClick={() => {
                                  const slides = [...slideEntries];
                                  const buttons = Array.isArray(slides[slideIndex].buttons)
                                    ? [...(slides[slideIndex].buttons as unknown[])]
                                    : [];
                                  const entry = buttons[buttonIndex] as Record<string, unknown>;
                                  buttons[buttonIndex] = { ...entry, iconImage: "", iconMediaId: "" };
                                  slides[slideIndex] = { ...slides[slideIndex], buttons };
                                  updateProps("slides", slides);
                                }}
                              >
                                <X size={15} /> Remove Icon Image
                              </button>
                            ) : null}
                          </Field>
                        </div>
                      </details>
                    ))}
                  </div>
                </details>
              );
            })}
            <button
              type="button"
              style={{ ...BUTTON_STYLE, width: "100%", marginTop: 12 }}
              onClick={() =>
                updateProps("slides", [
                  ...slideEntries,
                  {
                    id: `slide-${Date.now()}`,
                    heading: "Your Heading",
                    description: "<p>Add your text here.</p>",
                    backgroundColor: "#0c2f55",
                    headingColor: "#ffffff",
                    textColor: "#ffffff",
                    buttons: [
                      { text: "Learn More", url: "", width: "fit-content" },
                      { text: "Get Started", url: "", width: "fit-content" },
                    ],
                  },
                ])
              }
            >
              <Plus size={15} /> Add Slide
            </button>
          </ControlGroup>
        ) : null}

        {(node.type === "image-carousel" || node.type === "media-carousel") ? (
          <ControlGroup title="Carousel Media">
            {(() => {
              const listKey = node.type === "image-carousel" ? "images" : "items";
              const items = Array.isArray(node.props[listKey]) ? node.props[listKey] as unknown[] : [];
              const updateItem = (index: number, value: unknown) => {
                const next = [...items];
                next[index] = value;
                updateProps(listKey, next);
              };
              return (
                <>
                  {items.map((item, index) => {
                    const entry = item && typeof item === "object"
                      ? item as Record<string, unknown>
                      : { url: typeof item === "string" ? item : "" };
                    const mediaUrl = String(entry.url || entry.src || "");
                    return (
                      <details key={String(entry.id || index)} name={`connect-builder-carousel-${node.id}`} open={index === 0} style={{ padding: "8px 0", borderTop: "1px solid #e2e8f0" }}>
                        <summary style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, cursor: "pointer", listStyle: "none", fontWeight: 700, color: "#334155" }}>
                          <span>Image {index + 1}{entry.alt ? ` — ${String(entry.alt)}` : ""}</span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <button type="button" aria-label="Duplicate carousel item" title="Duplicate item" style={BUTTON_STYLE} onClick={(event) => { event.preventDefault(); event.stopPropagation(); const copy = { ...entry, id: `carousel-item-${Date.now()}-${index}` }; updateProps(listKey, [...items.slice(0, index + 1), copy, ...items.slice(index + 1)]); }}><Copy size={14} /></button>
                            <button type="button" aria-label="Delete carousel item" title="Delete item" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={(event) => { event.preventDefault(); event.stopPropagation(); updateProps(listKey, items.filter((_, itemIndex) => itemIndex !== index)); }}><Trash2 size={14} /></button>
                          </span>
                        </summary>
                        <div style={{ padding: "10px 0" }}>
                        {mediaUrl ? (
                          <img src={safeMediaUrl(mediaUrl)} alt="" style={{ width: "100%", maxHeight: 100, objectFit: "cover", display: "block", marginBottom: 6 }} />
                        ) : null}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 6 }}>
                          <button
                            type="button"
                            style={BUTTON_STYLE}
                            onClick={() => void openMediaLibrary("carouselItem", index)}
                          >
                            <ImageIcon size={15} /> Media Library
                          </button>
                          <button
                            type="button"
                            style={BUTTON_STYLE}
                            onClick={() => openImageUpload("carouselItem", index)}
                          >
                            <Upload size={15} /> Upload Image
                          </button>
                        </div>
                        <TextControl
                          label="Image URL"
                          value={mediaUrl}
                          onChange={(value) => updateItem(index, { ...entry, url: value })}
                        />
                        <TextControl
                          label="Image Alt Text"
                          value={String(entry.alt || "")}
                          onChange={(value) => updateItem(index, { ...entry, alt: value })}
                        />
                        {mediaUrl ? (
                          <button
                            type="button"
                            style={{ ...BUTTON_STYLE, width: "100%", color: "#b42318" }}
                            onClick={() => updateItem(index, { ...entry, url: "", src: "", mediaId: "" })}
                          >
                            <X size={15} /> Remove Image Reference
                          </button>
                        ) : null}

                        </div>
                      </details>
                    );
                  })}
                  <button
                    type="button"
                    style={{ ...BUTTON_STYLE, width: "100%", marginTop: 10 }}
                    onClick={() => updateProps(listKey, [...items, { url: "", alt: "" }])}
                  >
                    <Plus size={15} /> Add Image
                  </button>
                </>
              );
            })()}
          </ControlGroup>
        ) : null}
      </>
    );
  };

  const updateGridDimensions = (axis: "rows" | "columns", rawValue: number) => {
    if (!selectedId) return;
    const currentNode = findNode(layout.root, selectedId);
    if (!currentNode) return;

    const readCount = (value: unknown, fallback: number) => {
      const text = String(value || "").trim();
      const match = text.match(/^repeat\(\s*(\d+)/i);
      if (match) return Math.max(1, Math.min(12, Number(match[1])));
      if (!text || text === "auto" || text === "none") return fallback;
      return Math.max(1, Math.min(12, text.split(/\s+/).filter(Boolean).length));
    };

    const existingChildren = currentNode.children || [];
    const currentColumns = readCount(
      getResponsiveValue(currentNode.styles.gridTemplateColumns, device),
      Math.max(1, existingChildren.length || 1),
    );
    const currentRows = readCount(
      getResponsiveValue(currentNode.styles.gridTemplateRows, device),
      Math.max(1, Math.ceil((existingChildren.length || 1) / currentColumns)),
    );
    const rows = axis === "rows" ? Math.max(1, Math.min(12, Math.floor(rawValue || 1))) : currentRows;
    const columns = axis === "columns" ? Math.max(1, Math.min(12, Math.floor(rawValue || 1))) : currentColumns;
    const requiredCells = rows * columns;

    commitRoot(
      updateTree(layout.root, selectedId, (nodeToUpdate) => {
        const children = [...(nodeToUpdate.children || [])];
        const generatedCellsOnly = children.every((child) => child.props.layoutCell === true);

        if (generatedCellsOnly) {
          while (children.length < requiredCells) {
            const cell = createDefaultNode(
              "container",
              `Grid Cell ${children.length + 1}`,
              makeId("container"),
              { contentWidth: "100%", htmlTag: "div", layoutCell: true },
              [],
            );
            cell.styles = { ...cell.styles, minHeight: { desktop: "90px" } };
            children.push(cell);
          }

          while (children.length > requiredCells) {
            let removableIndex = -1;
            for (let index = children.length - 1; index >= 0; index -= 1) {
              const candidate = children[index];
              if (candidate.props.layoutCell === true && !(candidate.children || []).length) {
                removableIndex = index;
                break;
              }
            }
            if (removableIndex < 0) break;
            children.splice(removableIndex, 1);
          }
        }

        const toResponsiveStyleMap = (value: unknown): Record<string, unknown> => {
          if (value && typeof value === "object" && !Array.isArray(value)) {
            return value as Record<string, unknown>;
          }
          return value !== undefined && value !== null ? { desktop: value } : {};
        };
        const currentGridColumnsStyle = toResponsiveStyleMap(nodeToUpdate.styles.gridTemplateColumns);
        const currentGridRowsStyle = toResponsiveStyleMap(nodeToUpdate.styles.gridTemplateRows);
        const nextStyles: BuilderStyle = {
          ...nodeToUpdate.styles,
          gridTemplateColumns: {
            ...currentGridColumnsStyle,
            [device]: `repeat(${columns}, minmax(0, 1fr))`,
          },
          gridTemplateRows: {
            ...currentGridRowsStyle,
            [device]: `repeat(${rows}, minmax(100px, auto))`,
          },
        };

        return { ...nodeToUpdate, children, styles: nextStyles };
      }),
    );
  };
  const distributeSelectedChildrenEqually = () => {
    if (!selectedId) return;
    const selectedParent = findNode(layout.root, selectedId);
    if (!selectedParent) return;
    const layoutChildCount = (selectedParent.children || []).filter((child) =>
      LAYOUT_TYPES.has(child.type),
    ).length;
    if (layoutChildCount < 2) return;

    commitRoot(
      updateTree(layout.root, selectedId, (parentNode) => ({
        ...parentNode,
        children: (parentNode.children || []).map((child) => {
          if (!LAYOUT_TYPES.has(child.type)) return child;

          const nextStyles: BuilderStyle = { ...child.styles };
          const setForCurrentDevice = (
            key: "width" | "flexBasis" | "flexGrow" | "flexShrink",
            value: string,
          ) => {
            const currentValue = nextStyles[key];
            const current = currentValue && typeof currentValue === "object"
              ? currentValue as Record<string, unknown>
              : currentValue !== undefined && currentValue !== null
                ? { desktop: currentValue }
                : {};
            (nextStyles as unknown as Record<string, unknown>)[key] = {
              ...current,
              [device]: value,
            };
          };

          // auto width + 0 basis + grow 1 yields equal columns without gaps.
          setForCurrentDevice("width", "auto");
          setForCurrentDevice("flexBasis", "0%");
          setForCurrentDevice("flexGrow", "1");
          setForCurrentDevice("flexShrink", "1");

          return { ...child, styles: nextStyles };
        }),
      })),
    );
  };
  const renderLayoutPanel = () => {
    if (!selectedNode) return null;

    const node = selectedNode;
    const deviceProps = resolveBuilderProps(node.props, device);
    const selectedDisplay =
      getResponsiveValue(node.styles.display, device) ||
      (node.type === "grid" ? "grid" : "flex");
    const selectedDirection = String(
      getResponsiveValue(node.styles.direction, device) ||
        (node.type === "row" ? "row" : "column"),
    );
    const readTrackCount = (value: unknown, fallback: number) => {
      const text = String(value || "").trim();
      const repeat = text.match(/^repeat\(\s*(\d+)/i);
      if (repeat) return Math.max(1, Math.min(12, Number(repeat[1])));
      if (!text || text === "auto" || text === "none") return fallback;
      return Math.max(1, Math.min(12, text.split(/\s+/).filter(Boolean).length));
    };
    const currentGridColumns = readTrackCount(
      getResponsiveValue(node.styles.gridTemplateColumns, device),
      Math.max(1, node.children?.length || 1),
    );
    const currentGridRows = readTrackCount(
      getResponsiveValue(node.styles.gridTemplateRows, device),
      Math.max(1, Math.ceil((node.children?.length || 1) / currentGridColumns)),
    );
    const gridColumns = currentGridColumns;
    const gridRows = currentGridRows;
    const directLayoutChildren = (node.children || []).filter((child) =>
      LAYOUT_TYPES.has(child.type),
    );
    const selectedParentId = findParent(layout.root, node.id);
    const selectedParent = selectedParentId ? findNode(layout.root, selectedParentId) : null;
    const selectedParentStyles = selectedParent
      ? resolveBuilderStyles(selectedParent.styles, device)
      : null;
    const selectedParentDisplay = selectedParentStyles
      ? String(
          getResponsiveValue(selectedParentStyles.display, device) ||
            (selectedParent?.type === "grid" ? "grid" : "flex"),
        )
      : "";
    const selectedParentDirection = selectedParentStyles
      ? String(
          getResponsiveValue(selectedParentStyles.direction, device) ||
            (selectedParent?.type === "row" ? "row" : "column"),
        )
      : "";
    const isFlexRowChild =
      Boolean(selectedParent) &&
      selectedParentDisplay === "flex" &&
      selectedParentDirection.startsWith("row");
    const isGridChild = Boolean(selectedParent) && selectedParentDisplay === "grid";
    const contentWidthMode = String(deviceProps.contentWidth || "boxed").trim().toLowerCase();
    const isSectionOrContainer = ["section", "inner-section", "container"].includes(node.type);
    const hasLegacyBoxedWidth = isSectionOrContainer && contentWidthMode !== "full" && contentWidthMode !== "100%";
    const legacyOuterWidth = String(
      deviceProps.containerWidth || (!selectedParent ? settings.containerWidth || "1200px" : ""),
    ).trim();
    const legacyGap = getResponsiveValue(node.styles.gap, device);
    const rowGapValue = getResponsiveValue(node.styles.rowGap, device) ?? legacyGap ?? "0px";
    const columnGapValue = getResponsiveValue(node.styles.columnGap, device) ?? legacyGap ?? "0px";
    const storedLayoutWidth = String(getResponsiveValue(node.styles.width, device) || "").trim();
    const storedLayoutWidthMode = getWidthMode(node.advanced?.widthMode, device);
    const isDefaultRowWidth = storedLayoutWidth === "100%" && storedLayoutWidthMode === "default";
    const widthValue = storedLayoutWidth ||
      (hasLegacyBoxedWidth && storedLayoutWidthMode === "default" ? legacyOuterWidth : "") ||
      (isFlexRowChild && (!storedLayoutWidth || storedLayoutWidth.toLowerCase() === "auto" || isDefaultRowWidth) ? "auto" : "");
    const horizontalPosition = String(
      getResponsiveValue(node.styles.horizontalAlign, device) ||
        (!selectedParent && widthValue && widthValue !== "100%" && widthValue.toLowerCase() !== "auto"
          ? "center"
          : "left"),
    );
    const updateLayoutWidth = (value: string) => updateResponsiveStyle("width", value);
    const innerContentWidthValue = String(
      deviceProps.containerWidth || (!selectedParent ? settings.containerWidth || "1200px" : "1200px"),
    );
    const updateInnerContentWidth = (value: string) => {
      if (!selectedId) return;
      const preserveLegacyOuterWidth = Boolean(
        hasLegacyBoxedWidth && !storedLayoutWidth && legacyOuterWidth,
      );
      commitRoot(
        updateTree(layout.root, selectedId, (currentNode) => {
          const currentWidth = currentNode.styles.width;
          const widthByDevice = currentWidth && typeof currentWidth === "object"
            ? currentWidth as Record<string, unknown>
            : currentWidth !== undefined && currentWidth !== null
              ? { desktop: currentWidth }
              : {};
          return {
            ...currentNode,
            props: setBuilderPropForDevice(currentNode.props, "containerWidth", value, device),
            styles: preserveLegacyOuterWidth
              ? {
                  ...currentNode.styles,
                  width: { ...widthByDevice, [device]: legacyOuterWidth },
                }
              : currentNode.styles,
          };
        }),
      );
    };

    return (
      <>
        <ControlGroup title="General" defaultOpen>
          <TextControl
            label="Element Name"
            value={node.label}
            onChange={updateLabel}
          />
        </ControlGroup>

        <ControlGroup title="Layout" defaultOpen>
          <SelectControl
            label="Container Layout"
            value={String(selectedDisplay)}
            options={[
              { label: "Flexbox", value: "flex" },
              { label: "Grid", value: "grid" },
              { label: "Block (Legacy)", value: "block" },
            ]}
            onChange={(value) => updateResponsiveStyle("display", value)}
          />

          {selectedDisplay === "flex" ? (
            <>
              <SegmentedControl
                label="Direction"
                value={selectedDirection}
                options={[
                  { label: "", value: "row", title: "Row", icon: "ArrowRight" },
                  { label: "", value: "column", title: "Column", icon: "ArrowDown" },
                  { label: "", value: "row-reverse", title: "Row Reverse", icon: "ArrowLeft" },
                  { label: "", value: "column-reverse", title: "Column Reverse", icon: "ArrowUp" },
                ]}
                onChange={(value) => updateResponsiveStyle("direction", value)}
              />
              <SegmentedControl
                label="Justify Content"
                value={String(getResponsiveValue(node.styles.justifyContent, device) || "flex-start")}
                options={[
                  { label: "", value: "flex-start", title: "Start", icon: selectedDirection.startsWith("column") ? "AlignVerticalJustifyStart" : "AlignHorizontalJustifyStart" },
                  { label: "", value: "center", title: "Center", icon: selectedDirection.startsWith("column") ? "AlignVerticalJustifyCenter" : "AlignHorizontalJustifyCenter" },
                  { label: "", value: "flex-end", title: "End", icon: selectedDirection.startsWith("column") ? "AlignVerticalJustifyEnd" : "AlignHorizontalJustifyEnd" },
                  { label: "", value: "space-between", title: "Space Between", icon: selectedDirection.startsWith("column") ? "AlignVerticalSpaceBetween" : "AlignHorizontalSpaceBetween" },
                  { label: "", value: "space-around", title: "Space Around", icon: selectedDirection.startsWith("column") ? "AlignVerticalSpaceAround" : "AlignHorizontalSpaceAround" },
                  { label: "", value: "space-evenly", title: "Space Evenly", icon: selectedDirection.startsWith("column") ? "AlignVerticalDistributeCenter" : "AlignHorizontalDistributeCenter" },
                ]}
                onChange={(value) => updateResponsiveStyle("justifyContent", value)}
              />
              <SegmentedControl
                label="Align Items"
                value={String(getResponsiveValue(node.styles.alignItems, device) || "stretch")}
                options={[
                  { label: "", value: "flex-start", title: "Start", icon: selectedDirection.startsWith("column") ? "AlignHorizontalJustifyStart" : "AlignVerticalJustifyStart" },
                  { label: "", value: "center", title: "Center", icon: selectedDirection.startsWith("column") ? "AlignHorizontalJustifyCenter" : "AlignVerticalJustifyCenter" },
                  { label: "", value: "flex-end", title: "End", icon: selectedDirection.startsWith("column") ? "AlignHorizontalJustifyEnd" : "AlignVerticalJustifyEnd" },
                  { label: "", value: "stretch", title: "Stretch", icon: selectedDirection.startsWith("column") ? "StretchHorizontal" : "StretchVertical" },
                  { label: "", value: "baseline", title: "Baseline", icon: "Baseline" },
                ]}
                onChange={(value) => updateResponsiveStyle("alignItems", value)}
              />
              <SegmentedControl
                label="Wrap"
                value={String(getResponsiveValue(node.styles.flexWrap, device) || "nowrap")}
                options={[
                  { label: "", value: "nowrap", title: "No Wrap", icon: "ArrowRight" },
                  { label: "", value: "wrap", title: "Wrap", icon: "WrapText" },
                  { label: "", value: "wrap-reverse", title: "Wrap Reverse", icon: "ArrowDownUp" },
                ]}
                onChange={(value) => updateResponsiveStyle("flexWrap", value)}
              />
              {String(getResponsiveValue(node.styles.flexWrap, device) || "nowrap") !== "nowrap" ? (
                <SegmentedControl
                  label="Align Content"
                  value={String(getResponsiveValue(node.styles.alignContent, device) || "stretch")}
                  options={[
                    { label: "", value: "flex-start", title: "Start", icon: "AlignVerticalJustifyStart" },
                    { label: "", value: "center", title: "Center", icon: "AlignVerticalJustifyCenter" },
                    { label: "", value: "flex-end", title: "End", icon: "AlignVerticalJustifyEnd" },
                    { label: "", value: "space-between", title: "Space Between", icon: "AlignVerticalSpaceBetween" },
                    { label: "", value: "space-around", title: "Space Around", icon: "AlignVerticalSpaceAround" },
                    { label: "", value: "space-evenly", title: "Space Evenly", icon: "AlignVerticalDistributeCenter" },
                    { label: "", value: "stretch", title: "Stretch", icon: "StretchVertical" },
                  ]}
                  onChange={(value) => updateResponsiveStyle("alignContent", value)}
                />
              ) : null}
            </>
          ) : null}

          {(node.type === "section" || node.type === "container") ? (
            <SelectControl
              label="Content Width"
              value={contentWidthMode}
              options={[
                { label: "Boxed", value: "boxed" },
                { label: "Full Width", value: "full" },
                { label: "Custom", value: "custom" },
              ]}
              onChange={(value) => updateResponsiveProp("contentWidth", value)}
            />
          ) : null}

          <UnitControl
            key={`${node.id}-layout-width-${device}`}
            label="Width"
            value={widthValue}
            onChange={updateLayoutWidth}
            placeholder={isFlexRowChild || isGridChild ? "25% / 40% / auto" : "100%"}
            allowAuto={true}
          />

          {isSectionOrContainer ? (
            <SegmentedControl
              label="Horizontal Position"
              value={horizontalPosition}
              options={[
                { label: "", value: "left", title: "Align Left", icon: "AlignHorizontalJustifyStart" },
                { label: "", value: "center", title: "Align Center", icon: "AlignHorizontalJustifyCenter" },
                { label: "", value: "right", title: "Align Right", icon: "AlignHorizontalJustifyEnd" },
              ]}
              onChange={(value) => updateResponsiveStyle("horizontalAlign", value)}
            />
          ) : null}

          {isSectionOrContainer ? (
            <p style={{ margin: "-2px 0 8px", color: "#64748b", fontSize: 10, lineHeight: 1.5 }}>
              Width controls the outer Section/Container box. Content Width controls only the inner content area.
            </p>
          ) : null}

          <UnitControl
            label="Min Width"
            value={String(getResponsiveValue(node.styles.minWidth, device) || "")}
            onChange={(value) => updateResponsiveStyle("minWidth", value)}
            allowAuto={true}
          />
          <UnitControl
            label="Max Width"
            value={String(getResponsiveValue(node.styles.maxWidth, device) || "")}
            onChange={(value) => updateResponsiveStyle("maxWidth", value)}
            allowAuto={true}
          />

          {isSectionOrContainer && contentWidthMode !== "full" && contentWidthMode !== "100%" ? (
            <UnitControl
              key={`${node.id}-inner-content-width-${device}`}
              label="Inner Content Max Width"
              value={innerContentWidthValue}
              onChange={updateInnerContentWidth}
              placeholder="1200px"
              allowAuto={false}
            />
          ) : null}
          
          <UnitControl
            key={`${node.id}-layout-height-${device}`}
            label="Height"
            value={String(getResponsiveValue(node.styles.height, device) || "")}
            onChange={(value) => updateResponsiveStyle("height", value)}
            placeholder="auto"
            allowAuto={true}
          />
          <UnitControl
            key={`${node.id}-layout-min-height-${device}`}
            label="Min Height"
            value={String(getResponsiveValue(node.styles.minHeight, device) || "")}
            onChange={(value) => updateResponsiveStyle("minHeight", value)}
            placeholder="auto"
            allowAuto={true}
          />

          <div style={{ margin: "8px 0 10px", padding: "10px 0 0", borderTop: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 9, color: "#334155", fontSize: 12, fontWeight: 700 }}>
              <LayoutGrid size={14} aria-hidden="true" />
              <span>Items Gap</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <UnitControl
                label="Row"
                value={String(rowGapValue)}
                onChange={(value) => updateResponsiveStyle("rowGap", value)}
                allowAuto={false}
              />
              <UnitControl
                label="Column"
                value={String(columnGapValue)}
                onChange={(value) => updateResponsiveStyle("columnGap", value)}
                allowAuto={false}
              />
            </div>
          </div>

          {selectedDisplay === "grid" ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 7, margin: "8px 0", color: "#334155", fontSize: 12, fontWeight: 700 }}>
                <LayoutGrid size={14} aria-hidden="true" />
                <span>Grid Settings</span>
              </div>
              <div className={styles.gridDimensionControls}>
                <label>
                  <span>Grid Rows</span>
                  <input type="number" min={1} max={12} value={gridRows} onChange={(event) => updateGridDimensions("rows", Number(event.target.value))} />
                </label>
                <label>
                  <span>Grid Columns</span>
                  <input type="number" min={1} max={12} value={gridColumns} onChange={(event) => updateGridDimensions("columns", Number(event.target.value))} />
                </label>
              </div>
              <SelectControl
                label="Grid Auto Flow"
                value={String(getResponsiveValue(node.styles.gridAutoFlow, device) || "row")}
                options={["row", "column", "row dense", "column dense"].map((value) => ({ label: value, value }))}
                onChange={(value) => updateResponsiveStyle("gridAutoFlow", value)}
              />
              <SelectControl
                label="Justify Items"
                value={String(getResponsiveValue(node.styles.justifyItems, device) || "stretch")}
                options={["start", "center", "end", "stretch"].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }))}
                onChange={(value) => updateResponsiveStyle("justifyItems", value)}
              />
              <SelectControl
                label="Align Items"
                value={String(getResponsiveValue(node.styles.alignItems, device) || "stretch")}
                options={[
                  { label: "Start", value: "start" },
                  { label: "Center", value: "center" },
                  { label: "End", value: "end" },
                  { label: "Stretch", value: "stretch" },
                ]}
                onChange={(value) => updateResponsiveStyle("alignItems", value)}
              />
              <SelectControl
                label="Justify Content"
                value={String(getResponsiveValue(node.styles.justifyContent, device) || "flex-start")}
                options={[
                  { label: "Start", value: "start" },
                  { label: "Center", value: "center" },
                  { label: "End", value: "end" },
                  { label: "Space Between", value: "space-between" },
                  { label: "Space Around", value: "space-around" },
                  { label: "Space Evenly", value: "space-evenly" },
                ]}
                onChange={(value) => updateResponsiveStyle("justifyContent", value)}
              />
              <SelectControl
                label="Align Content"
                value={String(getResponsiveValue(node.styles.alignContent, device) || "stretch")}
                options={[
                  { label: "Start", value: "start" },
                  { label: "Center", value: "center" },
                  { label: "End", value: "end" },
                  { label: "Space Between", value: "space-between" },
                  { label: "Space Around", value: "space-around" },
                  { label: "Space Evenly", value: "space-evenly" },
                  { label: "Stretch", value: "stretch" },
                ]}
                onChange={(value) => updateResponsiveStyle("alignContent", value)}
              />
              <TextControl
                label="Grid Template Columns"
                value={String(getResponsiveValue(node.styles.gridTemplateColumns, device) || `repeat(${gridColumns}, minmax(0, 1fr))`)}
                onChange={(value) => updateResponsiveStyle("gridTemplateColumns", value)}
              />
              <TextControl
                label="Grid Template Rows"
                value={String(getResponsiveValue(node.styles.gridTemplateRows, device) || `repeat(${gridRows}, minmax(100px, auto))`)}
                onChange={(value) => updateResponsiveStyle("gridTemplateRows", value)}
              />
              <UnitControl
                label="Auto Columns"
                value={String(getResponsiveValue(node.styles.gridAutoColumns, device) || "auto")}
                onChange={(value) => updateResponsiveStyle("gridAutoColumns", value)}
                allowAuto={true}
              />
              <UnitControl
                label="Auto Rows"
                value={String(getResponsiveValue(node.styles.gridAutoRows, device) || "auto")}
                onChange={(value) => updateResponsiveStyle("gridAutoRows", value)}
                allowAuto={true}
              />
            </>
          ) : null}

          {selectedDisplay === "flex" && selectedDirection.startsWith("row") && directLayoutChildren.length > 1 ? (
            <div className={styles.layoutDistributionTools}>
              <button type="button" onClick={distributeSelectedChildrenEqually}>Equal widths</button>
              <p>Equalize all direct containers, or select an individual Container and set its Width.</p>
            </div>
          ) : null}

          <div style={{ margin: "12px 0 0", paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 9, color: "#334155", fontSize: 12, fontWeight: 700 }}>
              <Settings2 size={14} aria-hidden="true" />
              <span>Additional Options</span>
            </div>
            <SelectControl
              label="Overflow"
              value={String(node.styles.overflow || "visible")}
              options={["visible", "hidden", "auto", "scroll"].map((value) => ({ label: value, value }))}
              onChange={(value) => updateSimpleStyle("overflow", value)}
            />
            <SelectControl
              label="HTML Tag"
              value={String(node.advanced?.htmlTag || (node.type === "section" ? "section" : "div"))}
              options={["section", "div", "header", "footer", "nav", "main", "article", "aside"].map((value) => ({ label: value, value }))}
              onChange={(value) => updateAdvanced("htmlTag", value)}
            />
          </div>
        </ControlGroup>

        {Boolean(selectedParent) && selectedParentDisplay === "flex" ? (() => {
          const flexGrowRaw = getResponsiveValue(node.styles.flexGrow, device);
          const flexShrinkRaw = getResponsiveValue(node.styles.flexShrink, device);
          const flexBasisValue = String(getResponsiveValue(node.styles.flexBasis, device) || "").trim();
          const flexWidthValue = String(getResponsiveValue(node.styles.width, device) || "").trim();
          const hasFixedBasis = Boolean(
            flexBasisValue && !["auto", "0%"].includes(flexBasisValue.toLowerCase()),
          );
          const flexBasisMode = hasFixedBasis ? "custom" : "default";
          const hasSavedFlexSize = flexGrowRaw !== undefined && flexGrowRaw !== null || flexShrinkRaw !== undefined && flexShrinkRaw !== null;
          const flexGrowValue = Number(flexGrowRaw ?? (flexWidthValue && flexWidthValue !== "auto" ? 0 : 1));
          const flexShrinkValue = Number(flexShrinkRaw ?? (flexWidthValue && flexWidthValue !== "auto" ? 0 : 1));
          const flexSizeMode = !hasSavedFlexSize ? "default" :
            flexGrowValue === 1 && flexShrinkValue === 0 ? "grow" :
            flexGrowValue === 0 && flexShrinkValue === 1 ? "shrink" :
            flexGrowValue === 0 && flexShrinkValue === 0 ? "none" : "custom";
          const orderRaw = String(getResponsiveValue(node.styles.order, device) ?? "").trim();
          const orderNumber = Number(orderRaw || 0);
          const orderMode = orderNumber <= -99999 ? "start" : orderNumber >= 99999 ? "end" : orderRaw && orderRaw !== "0" ? "custom" : "default";

          return (
            <ControlGroup title="Flex Child">
              <div className={styles.inspectorControlStack}>
                <SelectControl
                  label="Flex Basis"
                  value={flexBasisMode}
                  options={[
                    { label: "Default", value: "default" },
                    { label: "Custom", value: "custom" },
                  ]}
                  onChange={(value) => updateResponsiveStyle("flexBasis", value === "custom" ? (flexBasisValue && flexBasisValue !== "0%" && flexBasisValue !== "auto" ? flexBasisValue : flexWidthValue && flexWidthValue !== "auto" ? flexWidthValue : "25%") : "auto")}
                />
                {flexBasisMode === "custom" ? (
                  <UnitControl
                    label="Custom Width"
                    value={flexBasisValue}
                    onChange={(value) => updateResponsiveStyle("flexBasis", value)}
                    placeholder="25% / 240px"
                    allowAuto={false}
                  />
                ) : null}
                <SegmentedControl
                  label="Align Self"
                  value={String(getResponsiveValue(node.styles.alignSelf, device) || "auto")}
                  options={[
                    { label: "", value: "auto", title: "Auto", icon: "CircleDot" },
                    { label: "", value: "flex-start", title: "Start", icon: "AlignStartVertical" },
                    { label: "", value: "center", title: "Center", icon: "AlignCenterVertical" },
                    { label: "", value: "flex-end", title: "End", icon: "AlignEndVertical" },
                    { label: "", value: "stretch", title: "Stretch", icon: "StretchVertical" },
                  ]}
                  onChange={(value) => updateResponsiveStyle("alignSelf", value)}
                />
                <SelectControl
                  label="Order"
                  value={orderMode}
                  options={[
                    { label: "Default", value: "default" },
                    { label: "Start", value: "start" },
                    { label: "End", value: "end" },
                    { label: "Custom", value: "custom" },
                  ]}
                  onChange={(value) => updateResponsiveStyle("order", value === "start" ? "-99999" : value === "end" ? "99999" : value === "custom" ? (orderRaw && orderRaw !== "-99999" && orderRaw !== "99999" ? orderRaw : "1") : "0")}
                />
                {orderMode === "custom" ? (
                  <TextControl label="Custom Order" value={orderRaw} onChange={(value) => updateResponsiveStyle("order", value)} />
                ) : null}
                <SelectControl
                  label="Size"
                  value={flexSizeMode}
                  options={[
                    { label: "Default", value: "default" },
                    { label: "None", value: "none" },
                    { label: "Grow", value: "grow" },
                    { label: "Shrink", value: "shrink" },
                    { label: "Custom", value: "custom" },
                  ]}
                  onChange={(value) => {
                    if (value === "grow") updateResponsiveStyles([["flexGrow", "1"], ["flexShrink", "0"]]);
                    else if (value === "shrink") updateResponsiveStyles([["flexGrow", "0"], ["flexShrink", "1"]]);
                    else if (value === "none") updateResponsiveStyles([["flexGrow", "0"], ["flexShrink", "0"]]);
                    else if (value === "default") updateResponsiveStyles([
                      ["flexGrow", flexWidthValue && flexWidthValue !== "auto" ? "0" : "1"],
                      ["flexShrink", flexWidthValue && flexWidthValue !== "auto" ? "0" : "1"],
                    ]);
                    else updateResponsiveStyles([["flexGrow", String(Number.isFinite(flexGrowValue) ? flexGrowValue : 1)], ["flexShrink", String(Number.isFinite(flexShrinkValue) ? flexShrinkValue : 1)]]);
                  }}
                />
                {flexSizeMode === "custom" ? (
                  <>
                    <TextControl label="Flex Grow" value={String(flexGrowRaw ?? "1")} onChange={(value) => updateResponsiveStyle("flexGrow", value)} />
                    <TextControl label="Flex Shrink" value={String(flexShrinkRaw ?? "1")} onChange={(value) => updateResponsiveStyle("flexShrink", value)} />
                  </>
                ) : null}
              </div>
            </ControlGroup>
          );
        })() : null}

        {Boolean(selectedParent) && selectedParentDisplay === "grid" ? (
          <ControlGroup title="Grid Item">
            <SelectControl
              label="Justify Self"
              value={String(getResponsiveValue(node.styles.justifySelf, device) || "stretch")}
              options={["start", "center", "end", "stretch"].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }))}
              onChange={(value) => updateResponsiveStyle("justifySelf", value)}
            />
            <SelectControl
              label="Align Self"
              value={String(getResponsiveValue(node.styles.alignSelf, device) || "auto")}
              options={[
                { label: "Auto", value: "auto" },
                { label: "Start", value: "start" },
                { label: "Center", value: "center" },
                { label: "End", value: "end" },
                { label: "Stretch", value: "stretch" },
              ]}
              onChange={(value) => updateResponsiveStyle("alignSelf", value)}
            />
            <TextControl label="Grid Column" value={String(getResponsiveValue(node.styles.gridColumn, device) || "")} onChange={(value) => updateResponsiveStyle("gridColumn", value)} />
            <TextControl label="Grid Row" value={String(getResponsiveValue(node.styles.gridRow, device) || "")} onChange={(value) => updateResponsiveStyle("gridRow", value)} />
          </ControlGroup>
        ) : null}
      </>
    );
  };
  const getStyleGroupState = (group: string) =>
    styleGroupStates[group] || "normal";

  const getSpecialStyleState = (group: string) => {
    const state = specialStyleStates[group] || "normal";
    return group === "menu" || state !== "active" ? state : "normal";
  };

  const renderStyleStateControl = (group: string) => (
    <StyleStateTabs
      label={group}
      value={getStyleGroupState(group)}
      options={[
        { label: "Normal", value: "normal" },
        { label: "Hover", value: "hover" },
      ]}
      onChange={(value) =>
        setStyleGroupStates((current) => ({
          ...current,
          [group]: value as "normal" | "hover",
        }))
      }
    />
  );

  const renderSpecialStateControl = (group: string, includeActive: boolean) => (
    <StyleStateTabs
      label={group}
      value={
        getSpecialStyleState(group) === "active" && !includeActive
          ? "normal"
          : getSpecialStyleState(group)
      }
      options={[
        { label: "Normal", value: "normal" },
        { label: "Hover", value: "hover" },
        ...(includeActive ? [{ label: "Active", value: "active" }] : []),
      ]}
      onChange={(value) =>
        setSpecialStyleStates((current) => ({
          ...current,
          [group]: value as "normal" | "hover" | "active",
        }))
      }
    />
  );

  const renderStylePanel = () => {
    if (!selectedNode) return null;

    const node = selectedNode;
    const deviceProps = resolveBuilderProps(node.props, device);
    const resolvedNodeStyles = resolveBuilderStyles(node.styles, device);
    const imageBoxTextStyleKey = getBuilderTextBoxStyleKey(node.type, imageBoxTextTarget);
    const imageBoxTextStyle = isBuilderTextBoxType(node.type)
      ? resolvedNodeStyles[imageBoxTextStyleKey] || {}
      : undefined;
    const imageBoxImageBorderState = getStyleGroupState("imageBoxImageBorder");
    const imageBoxImageStyle = resolvedNodeStyles.imageBoxImage || {};
    const imageBoxImageBorder = imageBoxImageBorderState === "normal"
      ? imageBoxImageStyle.border || {}
      : { ...(imageBoxImageStyle.border || {}), ...(imageBoxImageStyle.hoverBorder || {}) };
    const textColorState = getStyleGroupState("textColor");
    const backgroundState = getStyleGroupState("background");
    const typographyState = getStyleGroupState("typography");
    const borderState = getStyleGroupState("border");
    const shadowState = getStyleGroupState("shadow");
    const activeBoxShadow = String(
      shadowState === "normal"
        ? resolvedNodeStyles.boxShadow || ""
        : resolveBuilderStyleInteraction(resolvedNodeStyles, shadowState).boxShadow || "",
    );
    const shadowColorMatch = activeBoxShadow.match(/rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-f]{3,8}/i);
    const shadowColor = shadowColorMatch?.[0] || "rgba(0, 0, 0, 0.12)";
    const opacityState = getStyleGroupState("opacity");
    const filtersState = getStyleGroupState("filters");
    const menuVisualState = getSpecialStyleState("menu");
    const tabsVisualState = getSpecialStyleState("tabs");
    const isActiveMenuStyle = menuVisualState === "active";
    const isHoverStyle = backgroundState === "hover";
    const canEditBackgroundMedia =
      backgroundState === "normal" || backgroundState === "hover";
    const tabColorKey = tabsVisualState === "hover"
      ? "tabHoverColor"
      : tabsVisualState === "active"
        ? "tabActiveColor"
        : "tabNormalColor";
    const tabBackgroundKey = tabsVisualState === "hover"
      ? "tabHoverBackground"
      : tabsVisualState === "active"
        ? "tabActiveBackground"
        : "tabNormalBackground";
    const backgroundInteraction =
      backgroundState === "normal"
        ? undefined
        : resolveBuilderStyleInteraction(
            resolvedNodeStyles,
            backgroundState,
          ).background;
    const borderInteraction =
      borderState === "normal"
        ? undefined
        : resolveBuilderStyleInteraction(
            resolvedNodeStyles,
            borderState,
          ).border;
    const background =
      backgroundState === "normal"
        ? resolvedNodeStyles.background || {}
        : backgroundInteraction || {};
    const border =
      borderState === "normal"
        ? resolvedNodeStyles.border || {}
        : borderInteraction || {};
    const updateCurrentBackground = (
      key: keyof BuilderBackground,
      value: unknown,
    ) => {
      if (key === "color") {
        const currentColor =
          typeof background.color === "string"
            ? { desktop: background.color }
            : background.color || {};
        updateBackground(
          key,
          { ...currentColor, [device]: value },
          isHoverStyle,
        );
        return;
      }

      updateBackground(key, value, isHoverStyle);
    };

    const gradient = background.gradient || {};
    const textColorStyle = isBuilderTextBoxType(node.type)
      ? textColorState === "normal"
        ? imageBoxTextStyle?.color
        : imageBoxTextStyle?.hoverColor
      : textColorState === "normal"
        ? resolvedNodeStyles.color
        : resolveBuilderStyleInteraction(resolvedNodeStyles, textColorState).color;
    const currentTextColor = getResponsiveScalar(
      textColorStyle,
      device,
    );
    const typographyStyle = isBuilderTextBoxType(node.type)
      ? typographyState === "normal"
        ? imageBoxTextStyle?.typography || {}
        : imageBoxTextStyle?.hoverTypography || {}
      : typographyState === "normal"
        ? resolvedNodeStyles.typography || {}
        : resolveBuilderStyleInteraction(resolvedNodeStyles, typographyState).typography || {};
    const updateImageBoxTextColor = (value: string) => {
      if (!selectedId || !isBuilderTextBoxType(node.type)) return;
      const styleKey = imageBoxTextStyleKey;
      const colorKey =
        textColorState === "normal" ? "color" : "hoverColor";
      commitRoot(
        updateTree(layout.root, selectedId, (currentNode) => {
          const currentStyles = resolveBuilderStyles(
            currentNode.styles,
            device,
          );
          const currentTextStyle = currentStyles[styleKey] || {};
          return {
            ...currentNode,
            styles: setBuilderStyleForDevice(
              currentNode.styles,
              styleKey,
              { ...currentTextStyle, [colorKey]: value },
              device,
            ),
          };
        }),
      );
    };
    const opacityStyle =
      opacityState === "normal"
        ? resolvedNodeStyles.opacity
        : resolveBuilderStyleInteraction(
            resolvedNodeStyles,
            opacityState,
          ).opacity;
    const filtersStyle =
      filtersState === "normal"
        ? resolvedNodeStyles.filters
        : resolveBuilderStyleInteraction(
            resolvedNodeStyles,
            filtersState,
          ).filters;
    const updateCurrentFilters = (
      filter: keyof NonNullable<BuilderStyle["filters"]>,
      value: string,
    ) => {
      const current =
        filtersState === "normal"
          ? resolvedNodeStyles.filters
          : resolveBuilderStyleInteraction(
              resolvedNodeStyles,
              filtersState,
            ).filters || {};
      const next = {
        ...(current || {}),
        [filter]: value === "" ? undefined : Number(value),
      };
      if (filtersState === "normal") updateSimpleStyle("filters", next);
      else updateInteractionStyle(filtersState, "filters", next);
    };
    const updateCurrentOpacity = (value: number) => {
      if (opacityState === "normal") updateSimpleStyle("opacity", value);
      else if (opacityState === "hover") updateSimpleStyle("opacityHover", value);
      else updateInteractionStyle(opacityState, "opacity", value);
    };
    const menuStyleKey = menuItemScope === "submenu" ? "submenuItemStyles" : "menuItemStyles";
    const menuStyles = deviceProps[menuStyleKey] && typeof deviceProps[menuStyleKey] === "object"
      ? deviceProps[menuStyleKey] as Record<string, Record<string, Record<string, unknown>>>
      : {};
    const rawMenuDevice = menuStyles[device] || {};
    const desktopMenuDevice = menuStyles.desktop || {};
    const menuDevice = Object.fromEntries(
      (["normal", "hover", "active"] as const).map((state) => [
        state,
        {
          ...(desktopMenuDevice[state] || {}),
          ...(rawMenuDevice[state] || {}),
        },
      ]),
    ) as Record<string, Record<string, unknown>>;
    const activeMenuItemStyle = menuDevice[menuVisualState] || {};
    const updateMenuItemStyle = (key: "color" | "backgroundColor" | "iconColor" | "backgroundGradient", value: unknown) => {
      const next = {
        ...menuStyles,
        [device]: {
          ...rawMenuDevice,
          [menuVisualState]: {
            ...(rawMenuDevice[menuVisualState] || {}),
            [key]: value,
          },
        },
      };
      updateProps(menuStyleKey, next);
    };

    if (isImageNode) {
      return (
        <>
          <ControlGroup title="Image" defaultOpen>
            <SegmentedControl
              label="Alignment"
              value={String(deviceProps.alignment || "left")}
              options={[
                { label: "", value: "left", title: "Left", icon: "AlignLeft" },
                { label: "", value: "center", title: "Center", icon: "AlignCenter" },
                { label: "", value: "right", title: "Right", icon: "AlignRight" },
              ]}
              onChange={(value) => updateResponsiveProp("alignment", value)}
            />
            <UnitControl
              label="Width"
              value={String(getResponsiveValue(node.styles.width, device) || "")}
              onChange={(value) => updateResponsiveStyle("width", value)}
            />
            <UnitControl
              label="Height"
              value={String(getResponsiveValue(node.styles.height, device) || "")}
              onChange={(value) => updateResponsiveStyle("height", value)}
            />
            <SelectControl
              label="Object Fit"
              value={String(deviceProps.objectFit || "cover")}
              options={["cover", "contain", "fill", "none"].map((value) => ({
                label: value,
                value,
              }))}
              onChange={(value) => updateResponsiveProp("objectFit", value)}
            />
            <SelectControl
              label="Object Position"
              value={String(deviceProps.objectPosition || "center center")}
              options={[
                "center center",
                "left top",
                "left center",
                "left bottom",
                "right top",
                "right center",
                "right bottom",
              ].map((value) => ({ label: value, value }))}
              onChange={(value) => updateResponsiveProp("objectPosition", value)}
            />
            {renderStyleStateControl("opacity")}
            <Field label="Opacity">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={String(opacityStyle ?? 1)}
                onChange={(event) => updateCurrentOpacity(Number(event.target.value))}
                style={{ width: "100%" }}
              />
            </Field>
          </ControlGroup>
          <ControlGroup title="Border" defaultOpen>
            {renderStyleStateControl("border")}
            <SelectControl
              label="Border Type"
              value={String(border.style || "none")}
              options={["none", "solid", "dashed", "dotted", "double"].map((value) => ({ label: value, value }))}
              onChange={(value) => updateBorder("style", value as BuilderBorder["style"], borderState === "hover")}
            />
            <BorderWidthControls
              border={border}
              onChange={(patch) => updateBorderPatch(patch, borderState === "hover")}
            />
            <ColorControl
              label="Border Color"
              value={String(getResponsiveScalar(border.color, device) || "#dbe3ed")}
              onChange={(value) => {
                const currentColor = typeof border.color === "string" ? { desktop: border.color } : border.color || {};
                updateBorder("color", { ...currentColor, [device]: value }, borderState === "hover");
              }}
            />
            <BorderRadiusControls
              border={border}
              device={device}
              onChange={(patch) => updateBorderPatch(patch, borderState === "hover")}
            />
          </ControlGroup>
          <ControlGroup title="CSS Filters" defaultOpen={false}>
            {renderStyleStateControl("filters")}
            {(
              [
                "blur",
                "brightness",
                "contrast",
                "saturation",
                "hue",
                "grayscale",
                "sepia",
                "invert",
              ] as const
            ).map((filter) => (
              <TextControl
                key={filter}
                label={filter}
                value={String(filtersStyle?.[filter] ?? "")}
                onChange={(value) => updateCurrentFilters(filter, value)}
                type="number"
              />
            ))}
          </ControlGroup>
        </>
      );
    }

    return (
      <>
        {node.type === "video" ? (
          <ControlGroup title="Video Player Styling" defaultOpen>
            <SelectControl
              label="Aspect Ratio"
              value={String(deviceProps.aspectRatio || "16:9")}
              options={["16:9", "4:3", "1:1", "3:2", "9:16", "21:9"].map((value) => ({ label: value, value }))}
              onChange={(value) => updateResponsiveProp("aspectRatio", value)}
            />
            <SelectControl
              label="Object Fit"
              value={String(deviceProps.objectFit || "cover")}
              options={["cover", "contain", "fill"].map((value) => ({ label: value, value }))}
              onChange={(value) => updateResponsiveProp("objectFit", value)}
            />
            <ColorControl label="Overlay Color" value={String(deviceProps.overlayColor || "#000000")} onChange={(value) => updateResponsiveProp("overlayColor", value)} />
            <TextControl label="Overlay Opacity" type="number" value={String(deviceProps.overlayOpacity ?? 0.28)} onChange={(value) => updateResponsiveProp("overlayOpacity", Math.max(0, Math.min(1, Number(value) || 0)))} />
            <ColorControl label="Play Icon Color" value={String(deviceProps.playIconColor || "#ffffff")} onChange={(value) => updateResponsiveProp("playIconColor", value)} />
            <UnitControl label="Play Icon Size" value={String(deviceProps.playIconSize || "64px")} onChange={(value) => updateResponsiveProp("playIconSize", value)} allowAuto={false} />
            <ColorControl label="Embedded Controls Color" value={String(deviceProps.controlsColor || "#3984e8")} onChange={(value) => updateResponsiveProp("controlsColor", value)} />
          </ControlGroup>
        ) : null}

        {node.type === "menu" ? (
          <>
            <ControlGroup title="Navigation Menu Item Colors" defaultOpen>
              {renderSpecialStateControl("menu", true)}
              <p style={{ color: "#64748b", fontSize: 12, margin: "0 0 8px", lineHeight: 1.5 }}>
                Select Desktop, Tablet or Mobile in the Builder toolbar. Main-menu and submenu states are independent for each device.
              </p>
              <SegmentedControl
                label="Menu Item Group"
                value={menuItemScope}
                options={[{ label: "Main Menu", value: "main" }, { label: "Submenu", value: "submenu" }]}
                onChange={(value) => setMenuItemScope(value as "main" | "submenu")}
              />
              <ColorControl label="Text Color" value={String(activeMenuItemStyle.color || "#1f2937")} onChange={(value) => updateMenuItemStyle("color", value)} />
              <ColorControl label="Icon Color" value={String(activeMenuItemStyle.iconColor || activeMenuItemStyle.color || "#1f2937")} onChange={(value) => updateMenuItemStyle("iconColor", value)} />
              <SelectControl
                label="Background Type"
                value={activeMenuItemStyle.backgroundGradient ? "gradient" : "classic"}
                options={[{ label: "Classic", value: "classic" }, { label: "Gradient", value: "gradient" }]}
                onChange={(value) => {
                  if (value === "classic") {
                    updateMenuItemStyle("backgroundGradient", null);
                  } else {
                    updateMenuItemStyle("backgroundGradient", { angle: 135, color1: "#ffffff", color2: "#eaf1fb" });
                  }
                }}
              />
              {activeMenuItemStyle.backgroundGradient && typeof activeMenuItemStyle.backgroundGradient === "object" ? (() => {
                const gradient = activeMenuItemStyle.backgroundGradient as { angle?: number; color1?: string; color2?: string };
                return (
                  <>
                    <ColorControl label="Gradient Color 1" value={String(gradient.color1 || "#ffffff")} onChange={(value) => updateMenuItemStyle("backgroundGradient", { ...gradient, color1: value })} />
                    <ColorControl label="Gradient Color 2" value={String(gradient.color2 || "#eaf1fb")} onChange={(value) => updateMenuItemStyle("backgroundGradient", { ...gradient, color2: value })} />
                    <TextControl label="Gradient Angle" type="number" value={String(gradient.angle ?? 135)} onChange={(value) => updateMenuItemStyle("backgroundGradient", { ...gradient, angle: Math.max(0, Math.min(360, Number(value) || 0)) })} />
                  </>
                );
              })() : (
                <ColorControl label="Background Color" value={String(activeMenuItemStyle.backgroundColor || "transparent")} onChange={(value) => updateMenuItemStyle("backgroundColor", value)} />
              )}
            </ControlGroup>

            <ControlGroup title="Mobile Menu Panel" defaultOpen>
              <SelectControl
                label="Panel Background Type"
                value={String(deviceProps.mobilePanelBackgroundType || (deviceProps.mobilePanelGradient ? "gradient" : "classic"))}
                options={[{ label: "Classic", value: "classic" }, { label: "Gradient", value: "gradient" }]}
                onChange={(value) => {
                  updateResponsiveProps(value === "gradient"
                    ? {
                        mobilePanelBackgroundType: "gradient",
                        mobilePanelGradient: deviceProps.mobilePanelGradient && typeof deviceProps.mobilePanelGradient === "object"
                          ? deviceProps.mobilePanelGradient
                          : { angle: 135, color1: "#ffffff", color2: "#eaf1fb" },
                      }
                    : { mobilePanelBackgroundType: "classic" });
                }}
              />
              {deviceProps.mobilePanelBackgroundType === "gradient" || (!deviceProps.mobilePanelBackgroundType && deviceProps.mobilePanelGradient) ? (() => {
                const gradient = deviceProps.mobilePanelGradient && typeof deviceProps.mobilePanelGradient === "object"
                  ? deviceProps.mobilePanelGradient as { angle?: number; color1?: string; color2?: string }
                  : { angle: 135, color1: "#ffffff", color2: "#eaf1fb" };
                return (
                  <>
                    <ColorControl label="Panel Gradient Color 1" value={String(gradient.color1 || "#ffffff")} onChange={(value) => updateResponsiveProp("mobilePanelGradient", { ...gradient, color1: value })} />
                    <ColorControl label="Panel Gradient Color 2" value={String(gradient.color2 || "#eaf1fb")} onChange={(value) => updateResponsiveProp("mobilePanelGradient", { ...gradient, color2: value })} />
                    <TextControl label="Panel Gradient Angle" type="number" value={String(gradient.angle ?? 135)} onChange={(value) => updateResponsiveProp("mobilePanelGradient", { ...gradient, angle: Math.max(0, Math.min(360, Number(value) || 0)) })} />
                  </>
                );
              })() : (
                <ColorControl label="Panel Background Color" value={String(deviceProps.mobilePanelBackground || "#ffffff")} onChange={(value) => updateResponsiveProp("mobilePanelBackground", value)} />
              )}
              <ColorControl label="Panel Text Color" value={String(deviceProps.mobilePanelColor || "#1f2937")} onChange={(value) => updateResponsiveProp("mobilePanelColor", value)} />
              <ColorControl label="Panel Icon Color" value={String(deviceProps.mobilePanelIconColor || deviceProps.mobilePanelColor || "#1f2937")} onChange={(value) => updateResponsiveProp("mobilePanelIconColor", value)} />
              <ColorControl label="Backdrop / Overlay Color" value={String(deviceProps.mobileOverlayColor || "rgba(15, 23, 42, 0.48)")} onChange={(value) => updateResponsiveProp("mobileOverlayColor", value)} />
            </ControlGroup>

            {!isActiveMenuStyle ? (
              <ControlGroup title="Mobile Menu Toggle & Icons">
                <ColorControl
                  label="Toggle Icon Color"
                  value={String(menuVisualState === "hover" ? deviceProps.toggleHoverIconColor || "#3984e8" : deviceProps.iconColor || "#0c2f55")}
                  onChange={(value) => updateResponsiveProp(menuVisualState === "hover" ? "toggleHoverIconColor" : "iconColor", value)}
                />
                <ColorControl
                  label="Toggle Background Color"
                  value={String(menuVisualState === "hover" ? deviceProps.toggleHoverBackgroundColor || "transparent" : deviceProps.toggleBackgroundColor || "transparent")}
                  onChange={(value) => updateResponsiveProp(menuVisualState === "hover" ? "toggleHoverBackgroundColor" : "toggleBackgroundColor", value)}
                />
                <ColorControl
                  label="Close Icon Color"
                  value={String(menuVisualState === "hover" ? deviceProps.closeIconHoverColor || "#3984e8" : deviceProps.closeIconColor || deviceProps.iconColor || "#0c2f55")}
                  onChange={(value) => updateResponsiveProp(menuVisualState === "hover" ? "closeIconHoverColor" : "closeIconColor", value)}
                />
              </ControlGroup>
            ) : null}
          </>
        ) : null}
        {(node.type === "icon" || node.type === "icon-box" || node.type === "social-icons") ? (
          <ControlGroup title="Icon Styling" defaultOpen>
            <ColorControl label={node.type === "social-icons" ? "Normal Icon Color" : "Icon Color"} value={String(deviceProps.iconColor || "#3984e8")} onChange={(value) => { if (node.type === "social-icons") updateProps("useBrandColors", false); updateResponsiveProp("iconColor", value); }} />
            <UnitControl label="Icon Size" value={String(deviceProps.iconSize || deviceProps.size || "24px")} onChange={(value) => updateResponsiveProp(node.type === "icon" ? "size" : "iconSize", value)} allowAuto={false} />
            {node.type === "icon" ? (
              <>
                <SelectControl
                  label="View"
                  value={String(deviceProps.iconView || "default")}
                  options={[
                    { label: "Default", value: "default" },
                    { label: "Stacked (Background)", value: "stacked" },
                    { label: "Framed (Border)", value: "framed" },
                  ]}
                  onChange={(value) => updateResponsiveProp("iconView", value)}
                />
                {deviceProps.iconView === "stacked" || deviceProps.iconView === "framed" ? (
                  <>
                    <SelectControl
                      label="Shape"
                      value={String(deviceProps.iconShape || "circle")}
                      options={[{ label: "Circle", value: "circle" }, { label: "Square", value: "square" }]}
                      onChange={(value) => updateResponsiveProp("iconShape", value)}
                    />
                    <UnitControl label="Icon Padding" value={String(deviceProps.iconPadding || "10px")} onChange={(value) => updateResponsiveProp("iconPadding", value)} allowAuto={false} />
                    {deviceProps.iconView === "stacked" ? (
                      <ColorControl label="Background Color" value={String(deviceProps.iconBackground || "#0c2f55")} onChange={(value) => updateResponsiveProp("iconBackground", value)} />
                    ) : (
                      <>
                        <ColorControl label="Frame Color" value={String(deviceProps.iconFrameColor || "#0c2f55")} onChange={(value) => updateResponsiveProp("iconFrameColor", value)} />
                        <UnitControl label="Frame Width" value={String(deviceProps.iconFrameWidth || "1px")} onChange={(value) => updateResponsiveProp("iconFrameWidth", value)} allowAuto={false} />
                      </>
                    )}
                  </>
                ) : null}
              </>
            ) : null}
            {node.type === "social-icons" ? (
              <>
                <Field label="Use Brand Default Colors"><input type="checkbox" checked={deviceProps.useBrandColors !== false} onChange={(event) => updateProps("useBrandColors", event.target.checked)} /></Field>
                <ColorControl label="Background Color" value={String(deviceProps.iconBackground || "transparent")} onChange={(value) => updateResponsiveProp("iconBackground", value)} />
                <ColorControl label="Hover Icon Color" value={String(deviceProps.hoverIconColor || "#ffffff")} onChange={(value) => updateResponsiveProp("hoverIconColor", value)} />
                <ColorControl label="Hover Background Color" value={String(deviceProps.hoverBackgroundColor || "#0c2f55")} onChange={(value) => updateResponsiveProp("hoverBackgroundColor", value)} />
                <UnitControl label="Button Size" value={String(deviceProps.buttonSize || "40px")} onChange={(value) => updateResponsiveProp("buttonSize", value)} allowAuto={false} />
                <UnitControl label="Icon Gap" value={String(deviceProps.iconGap ?? deviceProps.gap ?? "12px")} onChange={(value) => updateResponsiveProp("iconGap", value)} allowAuto={false} />
                <SelectControl
                  label="Layout"
                  value={String(deviceProps.layoutMode || "inline")}
                  options={[
                    { label: "Inline", value: "inline" },
                    { label: "Block", value: "block" },
                  ]}
                  onChange={(value) => updateResponsiveProp("layoutMode", value)}
                />
                  <SelectControl
                    label="Horizontal Alignment"
                    value={String(deviceProps.horizontalAlignment || deviceProps.alignment || "inherit")}
                    options={[
                      { label: "Default (Container)", value: "inherit" },
                      { label: "Left", value: "left" },
                      { label: "Center", value: "center" },
                      { label: "Right", value: "right" },
                    ]}
                    onChange={(value) => updateResponsiveProp("horizontalAlignment", value)}
                  />
                  <SelectControl
                    label="Vertical Alignment"
                    value={String(deviceProps.verticalAlignment || "inherit")}
                    options={[
                      { label: "Default (Container)", value: "inherit" },
                      { label: "Top", value: "top" },
                      { label: "Center", value: "center" },
                      { label: "Bottom", value: "bottom" },
                    ]}
                    onChange={(value) => updateResponsiveProp("verticalAlignment", value)}
                  />
                  <p className={styles.mutedText}>Vertical alignment uses the available height of the parent container.</p>


                <UnitControl label="Shape Radius" value={String(deviceProps.shapeRadius || (deviceProps.shape === "square" ? "4px" : deviceProps.shape === "rounded" ? "10px" : "999px"))} onChange={(value) => updateResponsiveProp("shapeRadius", value)} allowAuto={false} />
              </>
            ) : null}
          </ControlGroup>
        ) : null}
        {node.type === "icon-list" ? (
          <>
            <ControlGroup title="List" defaultOpen>
              <UnitControl label="Space Between" value={String(deviceProps.itemSpacing ?? deviceProps.gap ?? "12px")} onChange={(value) => updateResponsiveProp("itemSpacing", value)} allowAuto={false} />

              <SegmentedControl
                label="Alignment"
                value={String(deviceProps.listAlignment || "left")}
                options={[{ label: "", value: "left", title: "Left", icon: "AlignLeft" }, { label: "", value: "center", title: "Center", icon: "AlignCenter" }, { label: "", value: "right", title: "Right", icon: "AlignRight" }]}
                onChange={(value) => updateResponsiveProp("listAlignment", value)}
              />
              <Field label="Divider"><input type="checkbox" checked={Boolean(deviceProps.divider)} onChange={(event) => updateResponsiveProp("divider", event.target.checked)} /></Field>
              <ColorControl label="Divider Color" value={String(deviceProps.dividerColor || "#e2e8f0")} onChange={(value) => updateResponsiveProp("dividerColor", value)} />
            </ControlGroup>
            <ControlGroup title="Icon">
              <UnitControl label="Size" value={String(deviceProps.iconSize || "16px")} onChange={(value) => updateResponsiveProp("iconSize", value)} allowAuto={false} />
              <ColorControl label="Color" value={String(deviceProps.iconColor || "#3984e8")} onChange={(value) => updateResponsiveProp("iconColor", value)} />
              <UnitControl label="Icon / Text Gap" value={String(deviceProps.iconGap || "9px")} onChange={(value) => updateResponsiveProp("iconGap", value)} allowAuto={false} />
            </ControlGroup>
            <ControlGroup title="Text">
              <ColorControl label="Text Color" value={String(deviceProps.textColor || "#334155")} onChange={(value) => updateResponsiveProp("textColor", value)} />
              <ColorControl label="Link Color" value={String(deviceProps.linkColor || "#334155")} onChange={(value) => updateResponsiveProp("linkColor", value)} />
            </ControlGroup>
          </>
        ) : null}                {(node.type === "tabs" || node.type === "post-tabs") ? (
          <ControlGroup title="Tabs Styling" defaultOpen>
            {renderSpecialStateControl("tabs", false)}
            <ColorControl
              label="Tab Text Color"
              value={String(deviceProps[tabColorKey] || (tabsVisualState === "active" ? "#ffffff" : "#334155"))}
              onChange={(value) => updateResponsiveProp(tabColorKey, value)}
            />
            <ColorControl
              label="Tab Background"
              value={String(deviceProps[tabBackgroundKey] || (tabsVisualState === "active" ? "#0c2f55" : "#f1f5f9"))}
              onChange={(value) => updateResponsiveProp(tabBackgroundKey, value)}
            />
            {node.type === "tabs" ? (
              <>
                <RangeUnitControl label="Tab Gap" value={String(deviceProps.tabGap || "6px")} onChange={(value) => updateResponsiveProp("tabGap", value)} min={0} max={60} />
                <SegmentedControl label="Alignment" value={String(deviceProps.tabAlignment || "left")} options={[{ label: "", value: "left", title: "Left", icon: "AlignLeft" }, { label: "", value: "center", title: "Center", icon: "AlignCenter" }, { label: "", value: "right", title: "Right", icon: "AlignRight" }]} onChange={(value) => updateResponsiveProp("tabAlignment", value)} />
                <UnitControl label="Tab Radius" value={String(deviceProps.tabRadius || "6px")} onChange={(value) => updateResponsiveProp("tabRadius", value)} allowAuto={false} />
                <UnitControl label="Tab Padding" value={String(deviceProps.tabPadding || "9px 14px")} onChange={(value) => updateResponsiveProp("tabPadding", value)} allowAuto={false} />
                <ColorControl label="Content Text Color" value={String(deviceProps.tabContentColor || "#334155")} onChange={(value) => updateResponsiveProp("tabContentColor", value)} />
                <ColorControl label="Content Background" value={String(deviceProps.tabContentBackground || "#ffffff")} onChange={(value) => updateResponsiveProp("tabContentBackground", value)} />
                <UnitControl label="Content Padding" value={String(deviceProps.tabContentPadding || "14px")} onChange={(value) => updateResponsiveProp("tabContentPadding", value)} allowAuto={false} />
                <ColorControl label="Divider Color" value={String(deviceProps.tabDividerColor || "#e2e8f0")} onChange={(value) => updateResponsiveProp("tabDividerColor", value)} />
                <UnitControl label="Icon Size" value={String(deviceProps.tabIconSize || "15px")} onChange={(value) => updateResponsiveProp("tabIconSize", value)} allowAuto={false} />
                <ColorControl label="Icon Color" value={String(deviceProps.tabIconColor || "#334155")} onChange={(value) => updateResponsiveProp("tabIconColor", value)} />
              </>
            ) : null}
          </ControlGroup>
        ) : null}
        {(node.type === "posts" || node.type === "loop-grid" || node.type === "loop-carousel" || node.type === "post-tabs") ? (
          <ControlGroup title="Post Cards Styling" defaultOpen>
            <TextControl
              label="Columns on this device"
              type="number"
              value={String(deviceProps.columns || (node.type === "post-tabs" ? 2 : 3))}
              onChange={(value) => updateResponsiveProp("columns", Math.max(1, Math.min(6, Number(value) || 1)))}
            />
            <ColorControl label="Card Background" value={String(deviceProps.cardBackground || "#ffffff")} onChange={(value) => updateResponsiveProp("cardBackground", value)} />
            <ColorControl label="Card Border Color" value={String(deviceProps.cardBorderColor || "#e2e8f0")} onChange={(value) => updateResponsiveProp("cardBorderColor", value)} />
            <UnitControl label="Card Border Radius" value={String(deviceProps.cardRadius || "8px")} onChange={(value) => updateResponsiveProp("cardRadius", value)} allowAuto={false} />
            <UnitControl label="Grid / Card Gap" value={String(deviceProps.gap || "18px")} onChange={(value) => updateResponsiveProp("gap", value)} allowAuto={false} />
            <UnitControl label="Image Height" value={String(deviceProps.imageHeight || "180px")} onChange={(value) => updateResponsiveProp("imageHeight", value)} />
          </ControlGroup>
        ) : null}
        {node.type === "price-table" ? (
          <ControlGroup title="Pricing Card Styling" defaultOpen>
            <ColorControl label="Card Background" value={String(deviceProps.cardBackground || "#ffffff")} onChange={(value) => updateResponsiveProp("cardBackground", value)} />
            <ColorControl label="Card Border" value={String(deviceProps.cardBorderColor || "#dbe3ed")} onChange={(value) => updateResponsiveProp("cardBorderColor", value)} />
            <ColorControl label="Title Color" value={String(deviceProps.titleColor || "#0c2f55")} onChange={(value) => updateResponsiveProp("titleColor", value)} />
            <ColorControl label="Price Color" value={String(deviceProps.priceColor || "#3984e8")} onChange={(value) => updateResponsiveProp("priceColor", value)} />
            <ColorControl label="Button Background" value={String(deviceProps.buttonBackground || "#0c2f55")} onChange={(value) => updateResponsiveProp("buttonBackground", value)} />
            <ColorControl label="Button Text Color" value={String(deviceProps.buttonColor || "#ffffff")} onChange={(value) => updateResponsiveProp("buttonColor", value)} />
          </ControlGroup>
        ) : null}
        {node.type === "accordion" ? (
          <ControlGroup title="Accordion Styling" defaultOpen>
            <ColorControl label="Title Text Color" value={String(deviceProps.titleColor || "#0c2f55")} onChange={(value) => updateResponsiveProp("titleColor", value)} />
            <ColorControl label="Title Background" value={String(deviceProps.titleBackground || "#f8fafc")} onChange={(value) => updateResponsiveProp("titleBackground", value)} />
            <UnitControl label="Header Padding" value={String(deviceProps.headerPadding || "12px 14px")} onChange={(value) => updateResponsiveProp("headerPadding", value)} allowAuto={false} />
            <ColorControl label="Content Text Color" value={String(deviceProps.contentColor || "#334155")} onChange={(value) => updateResponsiveProp("contentColor", value)} />
            <ColorControl label="Content Background" value={String(deviceProps.contentBackground || "#ffffff")} onChange={(value) => updateResponsiveProp("contentBackground", value)} />
            <UnitControl label="Content Padding" value={String(deviceProps.contentPadding || "12px 14px")} onChange={(value) => updateResponsiveProp("contentPadding", value)} allowAuto={false} />
            <RangeUnitControl label="Item Spacing" value={String(deviceProps.itemSpacing || "8px")} onChange={(value) => updateResponsiveProp("itemSpacing", value)} min={0} max={80} />
            <UnitControl label="Item Radius" value={String(deviceProps.itemRadius || "6px")} onChange={(value) => updateResponsiveProp("itemRadius", value)} allowAuto={false} />
            <ColorControl label="Divider Color" value={String(deviceProps.dividerColor || "#e2e8f0")} onChange={(value) => updateResponsiveProp("dividerColor", value)} />
            <UnitControl label="Item Icon Size" value={String(deviceProps.itemIconSize || "16px")} onChange={(value) => updateResponsiveProp("itemIconSize", value)} allowAuto={false} />
            <ColorControl label="Item Icon Color" value={String(deviceProps.itemIconColor || "#3984e8")} onChange={(value) => updateResponsiveProp("itemIconColor", value)} />
          </ControlGroup>
        ) : null}
        {node.type === "countdown" ? (
          <ControlGroup title="Countdown Styling" defaultOpen>
            <ColorControl label="Number Color" value={String(deviceProps.numberColor || "#ffffff")} onChange={(value) => updateResponsiveProp("numberColor", value)} />
            <ColorControl label="Label Color" value={String(deviceProps.labelColor || "#ffffff")} onChange={(value) => updateResponsiveProp("labelColor", value)} />
            <ColorControl label="Box Background" value={String(deviceProps.boxBackground || "#0c2f55")} onChange={(value) => updateResponsiveProp("boxBackground", value)} />
            <UnitControl label="Box Radius" value={String(deviceProps.boxRadius || "8px")} onChange={(value) => updateResponsiveProp("boxRadius", value)} allowAuto={false} />
          </ControlGroup>
        ) : null}
        {!LAYOUT_TYPES.has(node.type) ? (
        <ControlGroup title="Opacity">
          {renderStyleStateControl("opacity")}
          <Field label="Opacity">
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={String(opacityStyle ?? 1)}
              onChange={(event) =>
                updateCurrentOpacity(Number(event.target.value))
              }
              style={{ width: "100%" }}
            />
          </Field>
        </ControlGroup>
        ) : null}
        {!LAYOUT_TYPES.has(node.type) ? (
        <ControlGroup title="CSS Filters">
          {renderStyleStateControl("filters")}
          {(
            [
              "blur",
              "brightness",
              "contrast",
              "saturation",
              "hue",
              "grayscale",
              "sepia",
              "invert",
            ] as const
          ).map((filter) => (
            <TextControl
              key={filter}
              label={filter}
              value={String(filtersStyle?.[filter] ?? "")}
              onChange={(value) => updateCurrentFilters(filter, value)}
              type="number"
            />
          ))}
        </ControlGroup>
        ) : null}
        {node.type === "image-box" ? (
          <ControlGroup title="Image" defaultOpen>
            {renderStyleStateControl("imageBoxImageBorder")}
            <SelectControl
              label="Border Type"
              value={String(imageBoxImageBorder.style || "none")}
              options={["none", "solid", "dashed", "dotted", "double"].map((value) => ({ label: value, value }))}
              onChange={(value) => updateImageBoxImageBorder("style", value as BuilderBorder["style"])}
            />
            <BorderWidthControls
              border={imageBoxImageBorder}
              onChange={updateImageBoxImageBorderPatch}
            />
            <ColorControl
              label="Border Color"
              value={String(getResponsiveScalar(imageBoxImageBorder.color, device) || "#dbe3ed")}
              onChange={(value) => {
                const currentColor = typeof imageBoxImageBorder.color === "string"
                  ? { desktop: imageBoxImageBorder.color }
                  : imageBoxImageBorder.color || {};
                updateImageBoxImageBorder("color", { ...currentColor, [device]: value });
              }}
            />
            <BorderRadiusControls
              border={imageBoxImageBorder}
              device={device}
              onChange={updateImageBoxImageBorderPatch}
            />
          </ControlGroup>
        ) : null}
        {isBuilderTextBoxType(node.type) ? (
          <ControlGroup title={`${node.type === "icon-box" ? "Icon Box" : "Image Box"} Text`} defaultOpen>
            <SelectControl
              label="Text Element"
              value={imageBoxTextTarget}
              options={[{ label: "Title", value: "title" }, { label: "Description", value: "description" }]}
              onChange={(value) => setImageBoxTextTarget(value as "title" | "description")}
            />
            {renderStyleStateControl("textColor")}
            <ColorControl
              label={textColorState === "normal" ? "Text Color" : "Hover Text Color"}
              value={String(currentTextColor || "")}
              onChange={updateImageBoxTextColor}
            />
          </ControlGroup>
        ) : !LAYOUT_TYPES.has(node.type) && TEXT_TYPOGRAPHY_WIDGET_TYPES.has(node.type) && !["menu", "tabs", "post-tabs"].includes(node.type) ? (
          <ControlGroup title={node.type === "heading" ? "Heading Text Color" : "Text Color"} defaultOpen>
            {renderStyleStateControl("textColor")}
            <ColorControl
              label="Text Color"
              value={String(currentTextColor ?? (textColorState === "normal" ? "#334155" : ""))}
              onChange={(value) => {
                if (textColorState === "normal") updateResponsiveStyle("color", value);
                else updateResponsiveStyle("colorHover", value);
              }}
            />
          </ControlGroup>
        ) : null}

        {isBuilderTextBoxType(node.type) ? (
          <ControlGroup title="Content Alignment" defaultOpen>
            <SegmentedControl
              label="Text Alignment"
              value={String(deviceProps.contentAlignment || "center")}
              options={[
                { label: "", value: "left", title: "Left", icon: "AlignLeft" },
                { label: "", value: "center", title: "Center", icon: "AlignCenter" },
                { label: "", value: "right", title: "Right", icon: "AlignRight" },
                { label: "", value: "justify", title: "Justify", icon: "AlignJustify" },
              ]}
              onChange={(value) => updateResponsiveProp("contentAlignment", value)}
            />
          </ControlGroup>
        ) : null}

        <ControlGroup title="Background" defaultOpen={LAYOUT_TYPES.has(node.type)}>
          {renderStyleStateControl("background")}
          <SelectControl
            label="Background Type"
            value={String(background.type || "classic")}
            options={[
              { label: "Classic", value: "classic" },
              { label: "Gradient", value: "gradient" },
              ...(canEditBackgroundMedia ? [{ label: "Image", value: "image" }] : []),
              ...(canEditBackgroundMedia && LAYOUT_TYPES.has(node.type) && !isHoverStyle
                ? [
                    { label: "Video", value: "video" },
                    { label: "Slideshow", value: "slideshow" },
                  ]
                : []),
            ]}
            onChange={(value) =>
              updateCurrentBackground("type", value as BuilderBackground["type"])
            }
          />

          <ColorControl
            label="Background Color"
            value={String(getResponsiveScalar(background.color, device) || "transparent")}
            onChange={(value) => updateCurrentBackground("color", value)}
          />

          {background.type === "gradient" && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                <ColorControl
                  label="Color 1"
                  value={String(gradient.color1 || "#3984e8")}
                  onChange={(value) => updateCurrentBackground("gradient", { ...gradient, color1: value })}
                />

                <ColorControl
                  label="Color 2"
                  value={String(gradient.color2 || "#0c2f55")}
                  onChange={(value) => updateCurrentBackground("gradient", { ...gradient, color2: value })}
                />
              </div>

              <SelectControl
                label="Gradient Type"
                value={String(gradient.type || "linear")}
                options={[
                  { label: "Linear", value: "linear" },
                  { label: "Radial", value: "radial" },
                ]}
                onChange={(value) =>
                  updateCurrentBackground("gradient", {
                    ...gradient,
                    type: value as "linear" | "radial",
                  })
                }
              />

              <TextControl
                label="Angle"
                type="number"
                value={String(gradient.angle ?? 135)}
                onChange={(value) =>
                  updateCurrentBackground("gradient", {
                    ...gradient,
                    angle: Number(value),
                  })
                }
              />
            </>
          )}

          {canEditBackgroundMedia && background.type === "image" && (
            <>
              <button
                type="button"
                style={{
                  ...BUTTON_STYLE,
                  width: "100%",
                  marginBottom: 12,
                }}
                onClick={() => void openMediaLibrary(isHoverStyle ? "hoverBackground" : "background")}
              >
                <ImageIcon size={15} />
                Choose Background Image
              </button>
              <button
                type="button"
                style={{
                  ...BUTTON_STYLE,
                  width: "100%",
                  marginBottom: 12,
                }}
                onClick={() => openImageUpload(isHoverStyle ? "hoverBackground" : "background")}
              >
                <Upload size={15} />
                Upload Background Image
              </button>

              {background.image ? (
                <img
                  src={safeMediaUrl(background.image)}
                  alt={background.imageAlt || ""}
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: 140,
                    objectFit: "contain",
                    marginBottom: 12,
                    border: "1px solid #e2e8f0",
                  }}
                />
              ) : null}
              {background.image ? (
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 12, color: "#b42318" }}
                  onClick={() => clearBackgroundMedia(isHoverStyle, "image", "imageId")}
                >
                  <X size={15} /> Remove Background Image
                </button>
              ) : null}
<SelectControl
                label="Position"
                value={String(background.position || "center center")}
                options={[
                  "left top",
                  "left center",
                  "left bottom",
                  "center top",
                  "center center",
                  "center bottom",
                  "right top",
                  "right center",
                  "right bottom",
                ].map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={(value) => updateCurrentBackground("position", value)}
              />

              <SelectControl
                label="Display Size"
                value={String(background.size || "contain")}
                options={["cover", "contain", "auto", "100% 100%"].map(
                  (value) => ({
                    label: value === "contain"
                      ? "Contain (show full image)"
                      : value === "cover"
                        ? "Cover (fill area, crop edges)"
                        : value === "100% 100%"
                          ? "Stretch"
                          : value,
                    value,
                  }),
                )}
                onChange={(value) => updateCurrentBackground("size", value)}
              />
              <p className={styles.dimensionControlHint}>
                Contain keeps the whole image visible. Cover fills the area but may crop the edges.
              </p>

              <SelectControl
                label="Repeat"
                value={String(background.repeat || "no-repeat")}
                options={["no-repeat", "repeat", "repeat-x", "repeat-y"].map(
                  (value) => ({
                    label: value,
                    value,
                  }),
                )}
                onChange={(value) => updateCurrentBackground("repeat", value)}
              />

              <SelectControl
                label="Attachment"
                value={String(background.attachment || "scroll")}
                options={["scroll", "fixed", "local"].map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={(value) => updateCurrentBackground("attachment", value)}
              />

            </>
          )}

          {canEditBackgroundMedia && background.type === "slideshow" && LAYOUT_TYPES.has(node.type) ? (
            <>
              {(background.slideshow || []).map((slide, index) => (
                <div
                  key={slide.id || `${slide.url}-${index}`}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "64px minmax(0, 1fr) auto",
                    gap: 8,
                    alignItems: "center",
                    marginBottom: 8,
                    padding: 7,
                    border: "1px solid #e2e8f0",
                    borderRadius: 6,
                  }}
                >
                  <img
                    src={safeMediaUrl(slide.url)}
                    alt={slide.alt || ""}
                    style={{ width: 64, height: 44, objectFit: "cover", borderRadius: 4 }}
                  />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 11 }}>
                    {slide.alt || `Slide ${index + 1}`}
                  </span>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button
                      type="button"
                      aria-label={`Move slide ${index + 1} up`}
                      title="Move up"
                      disabled={index === 0}
                      style={BUTTON_STYLE}
                      onClick={() => {
                        const slides = [...(background.slideshow || [])];
                        [slides[index - 1], slides[index]] = [slides[index], slides[index - 1]];
                        updateCurrentBackground("slideshow", slides);
                      }}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      aria-label={`Move slide ${index + 1} down`}
                      title="Move down"
                      disabled={index === (background.slideshow?.length || 0) - 1}
                      style={BUTTON_STYLE}
                      onClick={() => {
                        const slides = [...(background.slideshow || [])];
                        [slides[index], slides[index + 1]] = [slides[index + 1], slides[index]];
                        updateCurrentBackground("slideshow", slides);
                      }}
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove slide ${index + 1}`}
                      title="Remove slide"
                      style={{ ...BUTTON_STYLE, color: "#b42318" }}
                      onClick={() => updateCurrentBackground(
                        "slideshow",
                        (background.slideshow || []).filter((_, slideIndex) => slideIndex !== index),
                      )}
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 10 }}
                onClick={() => void openMediaLibrary("backgroundSlideshow", background.slideshow?.length || 0)}
              >
                <ImageIcon size={15} /> Add Background Slide
              </button>
              <TextControl
                label="Slide Duration (ms)"
                type="number"
                value={String(background.slideshowDuration ?? 5000)}
                onChange={(value) => updateCurrentBackground("slideshowDuration", Math.max(1000, Number(value) || 5000))}
              />
              <TextControl
                label="Fade Duration (ms)"
                type="number"
                value={String(background.slideshowTransitionDuration ?? 600)}
                onChange={(value) => updateCurrentBackground("slideshowTransitionDuration", Math.max(0, Number(value) || 0))}
              />
              <SelectControl
                label="Transition"
                value={String(background.slideshowTransition || "fade")}
                options={[{ label: "Fade", value: "fade" }]}
                onChange={(value) => updateCurrentBackground("slideshowTransition", value)}
              />
            </>
          ) : null}

          {canEditBackgroundMedia && background.type === "video" ? (
            <div>
              <TextControl
                label="Background Video URL"
                value={String(background.videoUrl || "")}
                onChange={(value) => updateCurrentBackground("videoUrl", value)}
                placeholder="https://..."
              />
              {background.videoUrl ? (
                <button
                  type="button"
                  style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 10, color: "#b42318" }}
                  onClick={() => clearBackgroundMedia(isHoverStyle, "videoUrl")}
                >
                  <X size={15} /> Remove Background Video
                </button>
              ) : null}
              <TextControl
                label="Start Time (seconds)"
                type="number"
                value={String(background.videoStart ?? 0)}
                onChange={(value) => updateCurrentBackground("videoStart", Math.max(0, Number(value) || 0))}
              />
              <TextControl
                label="End Time (seconds)"
                type="number"
                value={String(background.videoEnd ?? 0)}
                onChange={(value) => updateCurrentBackground("videoEnd", Math.max(0, Number(value) || 0))}
              />
              <SelectControl
                label="Loop Video"
                value={background.videoLoop === false ? "false" : "true"}
                options={[{ label: "Yes", value: "true" }, { label: "No", value: "false" }]}
                onChange={(value) => updateCurrentBackground("videoLoop", value === "true")}
              />
              <SelectControl
                label="Mute Video"
                value={background.videoMute === false ? "false" : "true"}
                options={[{ label: "Yes", value: "true" }, { label: "No", value: "false" }]}
                onChange={(value) => updateCurrentBackground("videoMute", value === "true")}
              />
            </div>
          ) : null}
        </ControlGroup>

        <ControlGroup title="Background Overlay" defaultOpen={LAYOUT_TYPES.has(node.type)}>
          <ColorControl
            label="Overlay Color"
            value={String(background.overlayColor || "#000000")}
            onChange={(value) => updateCurrentBackground("overlayColor", value)}
          />
          <TextControl
            label="Opacity (0-1)"
            type="number"
            value={String(background.overlayOpacity ?? 0)}
            onChange={(value) => updateCurrentBackground("overlayOpacity", Math.max(0, Math.min(1, Number(value) || 0)))}
          />
          <Field label="Overlay Image">
            {background.overlayImage ? (
              <img src={safeMediaUrl(background.overlayImage)} alt="" style={{ display: "block", width: "100%", maxHeight: 100, objectFit: "contain", marginBottom: 8 }} />
            ) : null}
            <button type="button" style={{ ...BUTTON_STYLE, width: "100%", marginBottom: 6 }} onClick={() => void openMediaLibrary(isHoverStyle ? "hoverBackgroundOverlay" : "backgroundOverlay")}>
              <ImageIcon size={15} /> Choose Overlay Image
            </button>
            <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={() => openImageUpload(isHoverStyle ? "hoverBackgroundOverlay" : "backgroundOverlay")}>
              <Upload size={15} /> Upload Overlay Image
            </button>
            {background.overlayImage ? (
              <button type="button" style={{ ...BUTTON_STYLE, width: "100%", marginTop: 6, color: "#b42318" }} onClick={() => clearBackgroundMedia(isHoverStyle, "overlayImage", "overlayImageId")}>
                <X size={15} /> Remove Overlay Image
              </button>
            ) : null}
          </Field>
          <SelectControl
            label="Blend Mode"
            value={String(background.blendMode || "normal")}
            options={["normal", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"].map((value) => ({ label: value, value }))}
            onChange={(value) => updateCurrentBackground("blendMode", value)}
          />
          <p style={{ margin: "2px 0 0", color: "#64748b", fontSize: 10, lineHeight: 1.45 }}>
            Overlay settings use the same Normal / Hover state as Background above.
          </p>
        </ControlGroup>

        {!LAYOUT_TYPES.has(node.type) && TEXT_TYPOGRAPHY_WIDGET_TYPES.has(node.type) ? (
        <ControlGroup
          title={
            isBuilderTextBoxType(node.type)
              ? `${imageBoxTextTarget === "title" ? "Title" : "Description"} Typography`
              : "Typography"
          }
        >
          {renderStyleStateControl("typography")}
          <SelectControl
            label="Global Font Token"
            value={
              typographyStyle.fontFamily
                ?.match(/^var\(--builder-font-([a-zA-Z0-9_-]+)\)$/)?.[1] || ""
            }
            options={[
              { label: "Custom font", value: "" },
              ...globalStyles.fonts.map((font) => ({
                label: font.name,
                value: font.id,
              })),
            ]}
            onChange={(value) => {
              if (!selectedId) return;
              const token = globalStyles.fonts.find((font) => font.id === value);
              const nextTypography: BuilderTypography = {
                ...typographyStyle,
                fontFamily: token ? `var(--builder-font-${value})` : "",
                ...(token?.weight ? { fontWeight: `var(--builder-font-weight-${value})` } : {}),
                ...(token?.size ? { fontSize: { desktop: `var(--builder-font-size-${value})` } } : {}),
                ...(token?.lineHeight ? { lineHeight: `var(--builder-font-line-height-${value})` } : {}),
              };
              replaceTypography(nextTypography, typographyState);
            }}
          />
          <TextControl
            label="Google Font Family"
            value={String(typographyStyle.fontFamily || "")}
            onChange={(value) => updateTypography("fontFamily", value, false, typographyState)}
            placeholder="Choose or enter a Google Font"
            list="builder-google-fonts"
          />

          <UnitControl
            label="Font Size"
            value={String(
              getResponsiveValue(typographyStyle.fontSize, device) ||
                "",
            )}
            onChange={(value) => updateTypography("fontSize", value, true, typographyState)}
            allowAuto={false}
          />

          <SelectControl
            label="Font Weight"
            value={String(typographyStyle.fontWeight || "400")}
            options={[
              "100",
              "200",
              "300",
              "400",
              "500",
              "600",
              "700",
              "800",
              "900",
            ].map((value) => ({
              label: value,
              value,
            }))}
            onChange={(value) => updateTypography("fontWeight", value, false, typographyState)}
          />

          <UnitControl
            label="Line Height"
            value={String(typographyStyle.lineHeight || "")}
            onChange={(value) => updateTypography("lineHeight", value, false, typographyState)}
            allowAuto={false}
            allowUnitless
          />

          <UnitControl
            label="Letter Spacing"
            value={String(typographyStyle.letterSpacing || "")}
            onChange={(value) => updateTypography("letterSpacing", value, false, typographyState)}
            allowAuto={false}
          />

          <UnitControl
            label="Word Spacing"
            value={String(typographyStyle.wordSpacing || "")}
            onChange={(value) => updateTypography("wordSpacing", value, false, typographyState)}
            allowAuto={false}
          />

          <SelectControl
            label="Transform"
            value={String(typographyStyle.textTransform || "none")}
            options={["none", "uppercase", "lowercase", "capitalize"].map(
              (value) => ({
                label: value,
                value,
              }),
            )}
            onChange={(value) => updateTypography("textTransform", value, false, typographyState)}
          />

          <SelectControl
            label="Font Style"
            value={String(typographyStyle.fontStyle || "normal")}
            options={["normal", "italic", "oblique"].map((value) => ({
              label: value,
              value,
            }))}
            onChange={(value) => updateTypography("fontStyle", value, false, typographyState)}
          />

          <SelectControl
            label="Decoration"
            value={String(typographyStyle.textDecoration || "none")}
            options={["none", "underline", "overline", "line-through"].map(
              (value) => ({
                label: value,
                value,
              }),
            )}
            onChange={(value) => updateTypography("textDecoration", value, false, typographyState)}
          />

          <SegmentedControl
            label="Text Alignment"
            value={String(
              getResponsiveValue(typographyStyle.textAlign, device) ||
                "left",
            )}
            options={[
              { label: "", value: "left", title: "Left", icon: "AlignLeft" },
              { label: "", value: "center", title: "Center", icon: "AlignCenter" },
              { label: "", value: "right", title: "Right", icon: "AlignRight" },
              { label: "", value: "justify", title: "Justify", icon: "AlignJustify" },
            ]}
            onChange={(value) => updateTypography("textAlign", value, true, typographyState)}
          />

          <TextControl
            label="Text Shadow CSS"
            value={String(typographyStyle.textShadow || "")}
            onChange={(value) => updateTypography("textShadow", value, false, typographyState)}
            placeholder="0 2px 4px rgba(0,0,0,.2)"
          />
          <TextControl
            label="Text Stroke CSS"
            value={String(typographyStyle.textStroke || "")}
            onChange={(value) => updateTypography("textStroke", value, false, typographyState)}
            placeholder="1px #000000"
          />
          <SelectControl
            label="Blend Mode"
            value={String(
              typographyState === "normal"
                ? resolvedNodeStyles.blendMode || "normal"
                : resolveBuilderStyleInteraction(
                    resolvedNodeStyles,
                    typographyState,
                  ).blendMode || "normal",
            )}
            options={[
              "normal",
              "multiply",
              "screen",
              "overlay",
              "darken",
              "lighten",
              "color-dodge",
              "color-burn",
              "difference",
              "exclusion",
              "hue",
              "saturation",
              "color",
              "luminosity",
            ].map((value) => ({ label: value, value }))}
            onChange={(value) =>
              typographyState === "normal"
                ? updateSimpleStyle("blendMode", value)
                : updateInteractionStyle(typographyState, "blendMode", value)
            }
          />
        </ControlGroup>
        ) : null}

        {node.type === "text" ? (
          <ControlGroup title="Text Editor">
            <UnitControl
              label="Paragraph Spacing"
              value={String(deviceProps.paragraphSpacing || "16px")}
              onChange={(value) => updateResponsiveProp("paragraphSpacing", value)}
              allowAuto={false}
            />
            {renderStyleStateControl("textLinks")}
            <ColorControl
              label={getStyleGroupState("textLinks") === "hover" ? "Hover Link Color" : "Link Color"}
              value={String(
                getStyleGroupState("textLinks") === "hover"
                  ? deviceProps.linkHoverColor || ""
                  : deviceProps.linkColor || "",
              )}
              onChange={(value) =>
                updateResponsiveProp(
                  getStyleGroupState("textLinks") === "hover" ? "linkHoverColor" : "linkColor",
                  value,
                )
              }
            />
            {getStyleGroupState("textLinks") === "hover" ? (
              <TextControl
                label="Transition Duration"
                value={String(deviceProps.linkHoverTransitionDuration || "0s")}
                onChange={(value) => updateResponsiveProp("linkHoverTransitionDuration", value)}
                placeholder="0.3s"
              />
            ) : null}
          </ControlGroup>
        ) : null}

        {node.type === "text" && node.props.dropCap === true ? (
          <ControlGroup title="Drop Cap" defaultOpen>
            <SelectControl
              label="View"
              value={String(node.props.dropCapView || "default")}
              options={[
                { label: "Default", value: "default" },
                { label: "Stacked", value: "stacked" },
                { label: "Framed", value: "framed" },
              ]}
              onChange={(value) => updateProps("dropCapView", value)}
            />
            <ColorControl
              label="Primary Color"
              value={String(node.props.dropCapPrimaryColor || "#3984e8")}
              onChange={(value) => updateProps("dropCapPrimaryColor", value)}
            />
            {node.props.dropCapView !== "default" ? (
              <ColorControl
                label="Secondary Color"
                value={String(node.props.dropCapSecondaryColor || "#ffffff")}
                onChange={(value) => updateProps("dropCapSecondaryColor", value)}
              />
            ) : null}
            <TextControl
              label="Text Shadow CSS"
              value={String(node.props.dropCapTextShadow || "")}
              onChange={(value) => updateProps("dropCapTextShadow", value)}
              placeholder="0 1px 2px rgba(0,0,0,.2)"
            />
            {node.props.dropCapView !== "default" ? (
              <UnitControl
                label="Size"
                value={String(node.props.dropCapSize || "5px")}
                onChange={(value) => updateProps("dropCapSize", value)}
                allowAuto={false}
              />
            ) : null}
            <UnitControl
              label="Space"
              value={String(node.props.dropCapSpace || "10px")}
              onChange={(value) => updateProps("dropCapSpace", value)}
              allowAuto={false}
            />
            {node.props.dropCapView !== "default" ? (
              <UnitControl
                label="Border Radius"
                value={String(node.props.dropCapBorderRadius || "0%")}
                onChange={(value) => updateProps("dropCapBorderRadius", value)}
                allowAuto={false}
              />
            ) : null}
            {node.props.dropCapView === "framed" ? (
              <>
                <UnitControl label="Border Width Top" value={String(node.props.dropCapBorderTop || "0px")} onChange={(value) => updateProps("dropCapBorderTop", value)} allowAuto={false} />
                <UnitControl label="Border Width Right" value={String(node.props.dropCapBorderRight || "0px")} onChange={(value) => updateProps("dropCapBorderRight", value)} allowAuto={false} />
                <UnitControl label="Border Width Bottom" value={String(node.props.dropCapBorderBottom || "0px")} onChange={(value) => updateProps("dropCapBorderBottom", value)} allowAuto={false} />
                <UnitControl label="Border Width Left" value={String(node.props.dropCapBorderLeft || "0px")} onChange={(value) => updateProps("dropCapBorderLeft", value)} allowAuto={false} />
              </>
            ) : null}
            <ControlGroup title="Typography">
              <TextControl label="Font Family" value={String(node.props.dropCapFontFamily || "")} onChange={(value) => updateProps("dropCapFontFamily", value)} placeholder="Inherit" />
              <UnitControl label="Font Size" value={String(node.props.dropCapFontSize || "3.5em")} onChange={(value) => updateProps("dropCapFontSize", value)} allowAuto={false} />
              <SelectControl label="Font Weight" value={String(node.props.dropCapFontWeight || "700")} options={["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("dropCapFontWeight", value)} />
              <SelectControl label="Font Style" value={String(node.props.dropCapFontStyle || "normal")} options={["normal", "italic", "oblique"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("dropCapFontStyle", value)} />
              <UnitControl label="Line Height" value={String(node.props.dropCapLineHeight || "0.8")} onChange={(value) => updateProps("dropCapLineHeight", value)} allowAuto={false} allowUnitless />
              <SelectControl label="Transform" value={String(node.props.dropCapTextTransform || "none")} options={["none", "uppercase", "lowercase", "capitalize"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("dropCapTextTransform", value)} />
              <SelectControl label="Decoration" value={String(node.props.dropCapTextDecoration || "none")} options={["none", "underline", "overline", "line-through"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("dropCapTextDecoration", value)} />
            </ControlGroup>
          </ControlGroup>
        ) : null}

        {node.type === "divider" ? (
          <>
            <ControlGroup title="Divider" defaultOpen>
              <ColorControl label="Color" value={String(deviceProps.color || "#e2e8f0")} onChange={(value) => updateResponsiveProp("color", value)} />
              <UnitControl label="Weight" value={String(deviceProps.weight || deviceProps.thickness || "1px")} onChange={(value) => updateResponsiveProp("weight", value)} allowAuto={false} />
              <UnitControl label="Gap" value={String(deviceProps.gap || "15px")} onChange={(value) => updateResponsiveProp("gap", value)} allowAuto={false} />
            </ControlGroup>
            {node.props.look === "line_text" ? (
              <ControlGroup title="Text">
                <SegmentedControl label="Position" value={String(deviceProps.textAlign || "center")} options={[{ label: "", value: "left", title: "Left", icon: "AlignLeft" }, { label: "", value: "center", title: "Center", icon: "AlignCenter" }, { label: "", value: "right", title: "Right", icon: "AlignRight" }]} onChange={(value) => updateResponsiveProp("textAlign", value)} />
                <UnitControl label="Spacing" value={String(deviceProps.textSpacing || "12px")} onChange={(value) => updateResponsiveProp("textSpacing", value)} allowAuto={false} />
                <TextControl label="Font Family" value={String(deviceProps.textFontFamily || "")} onChange={(value) => updateResponsiveProp("textFontFamily", value)} placeholder="Inherit" />
                <UnitControl label="Font Size" value={String(deviceProps.textFontSize || "")} onChange={(value) => updateResponsiveProp("textFontSize", value)} allowAuto={false} />
                <SelectControl label="Font Weight" value={String(deviceProps.textFontWeight || "400")} options={["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((value) => ({ label: value, value }))} onChange={(value) => updateResponsiveProp("textFontWeight", value)} />
                <SelectControl label="Font Style" value={String(node.props.textFontStyle || "normal")} options={["normal", "italic", "oblique"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("textFontStyle", value)} />
                <UnitControl label="Line Height" value={String(deviceProps.textLineHeight || "")} onChange={(value) => updateResponsiveProp("textLineHeight", value)} allowAuto={false} allowUnitless />
                <UnitControl label="Letter Spacing" value={String(deviceProps.textLetterSpacing || "")} onChange={(value) => updateResponsiveProp("textLetterSpacing", value)} allowAuto={false} />
                <SelectControl label="Transform" value={String(node.props.textTransform || "none")} options={["none", "uppercase", "lowercase", "capitalize"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("textTransform", value)} />
                <SelectControl label="Decoration" value={String(node.props.textDecoration || "none")} options={["none", "underline", "overline", "line-through"].map((value) => ({ label: value, value }))} onChange={(value) => updateProps("textDecoration", value)} />
                <ColorControl label="Text Stroke Color" value={String(deviceProps.textStrokeColor || "#334155")} onChange={(value) => updateResponsiveProp("textStrokeColor", value)} />
                <UnitControl label="Text Stroke Width" value={String(deviceProps.textStrokeWidth || "0px")} onChange={(value) => updateResponsiveProp("textStrokeWidth", value)} allowAuto={false} />
                <TextControl label="Text Shadow CSS" value={String(deviceProps.textShadow || "")} onChange={(value) => updateResponsiveProp("textShadow", value)} placeholder="0 1px 2px rgba(0,0,0,.2)" />
              </ControlGroup>
            ) : null}
            {node.props.look === "line_icon" ? (
              <ControlGroup title="Icon">
                <SelectControl label="View" value={String(node.props.iconView || "default")} options={[{ label: "Default", value: "default" }, { label: "Stacked", value: "stacked" }, { label: "Framed", value: "framed" }]} onChange={(value) => updateProps("iconView", value)} />
                <UnitControl label="Size" value={String(deviceProps.iconSize || "16px")} onChange={(value) => updateResponsiveProp("iconSize", value)} allowAuto={false} />
                {node.props.iconView !== "default" ? <UnitControl label="Padding" value={String(deviceProps.iconPadding || "0px")} onChange={(value) => updateResponsiveProp("iconPadding", value)} allowAuto={false} /> : null}
                <ColorControl label="Primary Color" value={String(deviceProps.iconPrimaryColor || "#334155")} onChange={(value) => updateResponsiveProp("iconPrimaryColor", value)} />
                {node.props.iconView !== "default" ? <ColorControl label="Secondary Color" value={String(deviceProps.iconSecondaryColor || "#ffffff")} onChange={(value) => updateResponsiveProp("iconSecondaryColor", value)} /> : null}
                <SegmentedControl label="Position" value={String(node.props.iconAlign || "center")} options={[{ label: "", value: "left", title: "Left", icon: "AlignLeft" }, { label: "", value: "center", title: "Center", icon: "AlignCenter" }, { label: "", value: "right", title: "Right", icon: "AlignRight" }]} onChange={(value) => updateProps("iconAlign", value)} />
                <UnitControl label="Spacing" value={String(deviceProps.iconSpacing || "12px")} onChange={(value) => updateResponsiveProp("iconSpacing", value)} allowAuto={false} />
                <TextControl label="Rotate (deg)" type="number" value={String(Number.parseFloat(String(deviceProps.iconRotate || "0")) || 0)} onChange={(value) => updateResponsiveProp("iconRotate", `${Number(value) || 0}deg`)} />
                {node.props.iconView === "framed" ? <UnitControl label="Border Width" value={String(deviceProps.iconBorderWidth || "1px")} onChange={(value) => updateResponsiveProp("iconBorderWidth", value)} allowAuto={false} /> : null}
                {node.props.iconView !== "default" ? <UnitControl label="Border Radius" value={String(deviceProps.iconBorderRadius || "50%")} onChange={(value) => updateResponsiveProp("iconBorderRadius", value)} allowAuto={false} /> : null}
              </ControlGroup>
            ) : null}
          </>
        ) : null}

        {node.type === "alert" ? (
          <>
            <ControlGroup title="Alert" defaultOpen>
              <ColorControl
                label="Background Color"
                value={String(deviceProps.alertBackground || getBuilderAlertColors(node.props.alertType).background)}
                onChange={(value) => updateResponsiveProp("alertBackground", value)}
              />
              <ColorControl
                label="Side Border Color"
                value={String(deviceProps.alertBorderColor || getBuilderAlertColors(node.props.alertType).border)}
                onChange={(value) => updateResponsiveProp("alertBorderColor", value)}
              />
              <UnitControl
                label="Side Border Width"
                value={String(deviceProps.alertBorderWidth || "4px")}
                onChange={(value) => updateResponsiveProp("alertBorderWidth", value)}
                allowAuto={false}
              />
            </ControlGroup>
            <ControlGroup title="Title">
              <ColorControl label="Text Color" value={String(deviceProps.titleColor || "")} onChange={(value) => updateResponsiveProp("titleColor", value)} />
              <UnitControl label="Font Size" value={String(deviceProps.titleFontSize || "16px")} onChange={(value) => updateResponsiveProp("titleFontSize", value)} allowAuto={false} />
              <SelectControl label="Font Weight" value={String(deviceProps.titleFontWeight || "700")} options={["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((value) => ({ label: value, value }))} onChange={(value) => updateResponsiveProp("titleFontWeight", value)} />
              <TextControl label="Text Shadow CSS" value={String(deviceProps.titleTextShadow || "")} onChange={(value) => updateResponsiveProp("titleTextShadow", value)} placeholder="0 1px 2px rgba(0,0,0,.2)" />
            </ControlGroup>
            <ControlGroup title="Description">
              <ColorControl label="Text Color" value={String(deviceProps.descriptionColor || "")} onChange={(value) => updateResponsiveProp("descriptionColor", value)} />
              <UnitControl label="Font Size" value={String(deviceProps.descriptionFontSize || "14px")} onChange={(value) => updateResponsiveProp("descriptionFontSize", value)} allowAuto={false} />
              <SelectControl label="Font Weight" value={String(deviceProps.descriptionFontWeight || "400")} options={["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((value) => ({ label: value, value }))} onChange={(value) => updateResponsiveProp("descriptionFontWeight", value)} />
              <TextControl label="Text Shadow CSS" value={String(deviceProps.descriptionTextShadow || "")} onChange={(value) => updateResponsiveProp("descriptionTextShadow", value)} placeholder="0 1px 2px rgba(0,0,0,.2)" />
            </ControlGroup>
            {node.props.dismissible !== false ? (
              <ControlGroup title="Dismiss Icon">
                <UnitControl label="Size" value={String(deviceProps.dismissIconSize || "16px")} onChange={(value) => updateResponsiveProp("dismissIconSize", value)} allowAuto={false} />
                <UnitControl label="Vertical Position" value={String(deviceProps.dismissIconVerticalPosition || "6px")} onChange={(value) => updateResponsiveProp("dismissIconVerticalPosition", value)} allowAuto={false} />
                <UnitControl label="Horizontal Position" value={String(deviceProps.dismissIconHorizontalPosition || "7px")} onChange={(value) => updateResponsiveProp("dismissIconHorizontalPosition", value)} allowAuto={false} />
                {renderStyleStateControl("alertDismissIcon")}
                {getStyleGroupState("alertDismissIcon") === "hover" ? (
                  <>
                    <ColorControl label="Hover Color" value={String(deviceProps.dismissIconHoverColor || deviceProps.dismissIconNormalColor || "")} onChange={(value) => updateResponsiveProp("dismissIconHoverColor", value)} />
                    <TextControl label="Transition Duration (s)" type="number" value={String(Number.parseFloat(String(deviceProps.dismissIconTransitionDuration || "0.2")) || 0)} onChange={(value) => updateResponsiveProp("dismissIconTransitionDuration", `${Math.max(0, Number(value) || 0)}s`)} />
                  </>
                ) : (
                  <ColorControl label="Color" value={String(deviceProps.dismissIconNormalColor || "")} onChange={(value) => updateResponsiveProp("dismissIconNormalColor", value)} />
                )}
              </ControlGroup>
            ) : null}
          </>
        ) : null}

        {node.type === "counter" ? (
          <>
            <ControlGroup title="Number">
              <ColorControl label="Text Color" value={String(deviceProps.numberColor || "#0c2f55")} onChange={(value) => updateResponsiveProp("numberColor", value)} />
              <UnitControl label="Font Size" value={String(deviceProps.numberFontSize || "28px")} onChange={(value) => updateResponsiveProp("numberFontSize", value)} allowAuto={false} />
              <SelectControl label="Font Weight" value={String(deviceProps.numberFontWeight || "700")} options={["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((value) => ({ label: value, value }))} onChange={(value) => updateResponsiveProp("numberFontWeight", value)} />
            </ControlGroup>
            <ControlGroup title="Title">
              <ColorControl label="Text Color" value={String(deviceProps.titleColor || "#64748b")} onChange={(value) => updateResponsiveProp("titleColor", value)} />
              <UnitControl label="Font Size" value={String(deviceProps.titleFontSize || "16px")} onChange={(value) => updateResponsiveProp("titleFontSize", value)} allowAuto={false} />
              <SelectControl label="Font Weight" value={String(deviceProps.titleFontWeight || "400")} options={["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((value) => ({ label: value, value }))} onChange={(value) => updateResponsiveProp("titleFontWeight", value)} />
            </ControlGroup>
          </>
        ) : null}

        {node.type === "progress" ? (
          <ControlGroup title="Progress Bar">
            <ColorControl label="Title Color" value={String(deviceProps.titleColor || "#0c2f55")} onChange={(value) => updateResponsiveProp("titleColor", value)} />
            <ColorControl label="Percentage Color" value={String(deviceProps.percentageColor || "#ffffff")} onChange={(value) => updateResponsiveProp("percentageColor", value)} />
            <ColorControl label="Bar Color" value={String(deviceProps.barColor || getBuilderProgressColor(node.props.progressType))} onChange={(value) => updateResponsiveProp("barColor", value)} />
            <ColorControl label="Background Color" value={String(deviceProps.barBackgroundColor || "#e2e8f0")} onChange={(value) => updateResponsiveProp("barBackgroundColor", value)} />
            <UnitControl label="Bar Height" value={String(deviceProps.barHeight || "9px")} onChange={(value) => updateResponsiveProp("barHeight", value)} allowAuto={false} />
            <UnitControl label="Border Radius" value={String(deviceProps.barBorderRadius || "20px")} onChange={(value) => updateResponsiveProp("barBorderRadius", value)} allowAuto={false} />
          </ControlGroup>
        ) : null}

        {node.type === "rating" ? (
          <ControlGroup title="Rating">
            <UnitControl label="Icon Size" value={String(deviceProps.iconSize || "16px")} onChange={(value) => updateResponsiveProp("iconSize", value)} allowAuto={false} />
            <UnitControl label="Icon Gap" value={String(deviceProps.iconGap || "0px")} onChange={(value) => updateResponsiveProp("iconGap", value)} allowAuto={false} />
            <SelectControl label="Alignment" value={String(deviceProps.iconAlignment || "left")} options={["left", "center", "right"].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value }))} onChange={(value) => updateResponsiveProp("iconAlignment", value)} />
            <ColorControl label="Icon Color" value={String(deviceProps.iconColor || "#f5a623")} onChange={(value) => updateResponsiveProp("iconColor", value)} />
            <ColorControl label="Unmarked Icon Color" value={String(deviceProps.iconUnmarkedColor || "#d3d3d3")} onChange={(value) => updateResponsiveProp("iconUnmarkedColor", value)} />
          </ControlGroup>
        ) : null}

        <ControlGroup title={LAYOUT_TYPES.has(node.type) ? "Border" : "Border & Shadow"} defaultOpen={LAYOUT_TYPES.has(node.type)}>
          {renderStyleStateControl("border")}
          <SelectControl
            label="Border Type"
            value={String(border.style || "none")}
            options={["none", "solid", "dashed", "dotted", "double"].map(
              (value) => ({
                label: value,
                value,
              }),
            )}
            onChange={(value) =>
              updateBorder(
                "style",
                value as BuilderBorder["style"],
                borderState === "hover",
              )
            }
          />

          <BorderWidthControls
            border={border}
            onChange={(patch) => updateBorderPatch(patch, borderState === "hover")}
          />

          <ColorControl
            label="Border Color"
            value={String(getResponsiveScalar(border.color, device) || "#dbe3ed")}
            onChange={(value) => {
              const currentBorder = border;
              const currentColor = typeof currentBorder.color === "string"
                ? { desktop: currentBorder.color }
                : currentBorder.color || {};
              const nextColor = { ...currentColor, [device]: value };
              updateBorder("color", nextColor, borderState === "hover");
            }}
          />

          <BorderRadiusControls
            border={border}
            device={device}
            onChange={(patch) => updateBorderPatch(patch, borderState === "hover")}
          />

          {renderStyleStateControl("shadow")}
          <TextControl
            label="Box Shadow"
            value={activeBoxShadow}
            onChange={(value) => {
              if (shadowState === "normal") updateSimpleStyle("boxShadow", value);
              else updateSimpleStyle("boxShadowHover", value);
            }}
            placeholder="0 4px 12px rgba(0,0,0,.12)"
          />
          <ColorControl
            label="Shadow Color"
            value={shadowColor}
            onChange={(value) => {
              const base = activeBoxShadow && activeBoxShadow !== "none"
                ? activeBoxShadow
                : "0 4px 12px rgba(0, 0, 0, 0.12)";
              const existing = base.match(/rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-f]{3,8}/i)?.[0];
              const nextShadow = existing ? base.replace(existing, value) : `${base} ${value}`;
              if (shadowState === "normal") updateSimpleStyle("boxShadow", nextShadow);
              else updateSimpleStyle("boxShadowHover", nextShadow);
            }}
          />

        </ControlGroup>
      </>
    );
  };

  const renderAdvancedPanel = () => {
    if (!selectedNode) return null;

    const node = selectedNode;
    const transformState = getStyleGroupState("transform");
    const resolvedStyles = resolveBuilderStyles(node.styles, device);
    const transform =
      transformState === "normal"
        ? resolvedStyles.transformSettings || {}
        : resolveBuilderStyleInteraction(
            resolvedStyles,
            transformState,
          ).transformSettings || {};
    const currentOrder = String(getResponsiveValue(node.styles.order, device) || "");
    const updateTransform = (
      key: keyof NonNullable<BuilderStyle["transformSettings"]>,
      value: unknown,
    ) => {
      if (transformState === "normal") {
        updateSimpleStyle("transformSettings", { ...transform, [key]: value });
      } else {
        const current =
          resolvedStyles.interactionStates?.hover?.transformSettings ||
          resolvedStyles.transformSettingsHover ||
          {};
        updateSimpleStyle("transformSettingsHover", { ...current, [key]: value });
      }
    };
    const updateFlexSize = (value: string) => {
      if (!selectedId) return;

      commitRoot(
        updateTree(layout.root, selectedId, (currentNode) => ({
          ...currentNode,
          styles: {
            ...currentNode.styles,
            flexGrow: {
              ...(currentNode.styles.flexGrow || {}),
              [device]: value === "grow" ? "1" : "0",
            },
            flexShrink: {
              ...(currentNode.styles.flexShrink || {}),
              [device]: value === "shrink" ? "1" : "0",
            },
          },
        })),
      );
    };

    return (
      <>
        <ControlGroup title="Layout" defaultOpen>
          <SpacingControl
            label="Margin"
            value={selectedMargin}
            onChange={(value) => updateSpacing("margin", value)}
          />
          <SpacingControl
            label="Padding"
            value={selectedPadding}
            onChange={(value) => updateSpacing("padding", value)}
          />
          <SegmentedControl
            label="Width"
            value={getWidthMode(node.advanced?.widthMode, device)}
            options={[
              { label: "", value: "default", icon: "PanelTop", title: "Default" },
              { label: "", value: "inline", icon: "Minimize2", title: "Inline / Auto" },
              { label: "", value: "full", icon: "Maximize2", title: "Full Width" },
              { label: "", value: "custom", icon: "Ruler", title: "Custom Width" },
            ]}
            onChange={(value) => updateResponsiveAdvancedWidthMode(value as "default" | "inline" | "full" | "custom")}
          />
          {getWidthMode(node.advanced?.widthMode, device) === "custom" ? (
            <UnitControl
              label="Custom Width"
              value={String(getResponsiveValue(node.styles.width, device) || "")}
              onChange={(value) => updateResponsiveStyle("width", value)}
              placeholder="240px"
            />
          ) : null}
          <SegmentedControl
            label="Align Self"
            value={String(getResponsiveValue(node.styles.alignSelf, device) || "auto")}
            options={[
              { label: "", value: "auto", icon: "Minus", title: "Auto" },
              { label: "", value: "flex-start", icon: "AlignStartVertical", title: "Start" },
              { label: "", value: "center", icon: "AlignCenterVertical", title: "Center" },
              { label: "", value: "flex-end", icon: "AlignEndVertical", title: "End" },
              { label: "", value: "stretch", icon: "StretchVertical", title: "Stretch" },
              { label: "", value: "baseline", icon: "Baseline", title: "Baseline" },
            ]}
            onChange={(value) => updateResponsiveStyle("alignSelf", value)}
          />
          <SelectControl
            label="Order"
            value={currentOrder === "-1" || currentOrder === "1" ? currentOrder : currentOrder ? "custom" : "default"}
            options={[
              { label: "Default", value: "default" },
              { label: "Start", value: "-1" },
              { label: "End", value: "1" },
              { label: "Custom", value: "custom" },
            ]}
            onChange={(value) => {
              updateResponsiveStyle("order", value === "custom" ? (currentOrder || "2") : value === "default" ? "" : value);
            }}
          />
          <SelectControl
            label="Size"
            value={
              Number(getResponsiveValue(node.styles.flexGrow, device)) > 0
                ? "grow"
                : Number(getResponsiveValue(node.styles.flexShrink, device)) > 0
                  ? "shrink"
                  : "default"
            }
            options={[
              { label: "Default", value: "default" },
              { label: "Grow", value: "grow" },
              { label: "Shrink", value: "shrink" },
            ]}
            onChange={updateFlexSize}
          />
          {currentOrder && currentOrder !== "-1" && currentOrder !== "1" ? (
            <TextControl
              label="Custom Order Value"
              type="number"
              value={currentOrder}
              onChange={(value) => updateResponsiveStyle("order", value)}
            />
          ) : null}

          <SelectControl
            label="Position"
            value={String(node.styles.position || "default")}
            options={[
              "default",
              "static",
              "relative",
              "absolute",
              "fixed",
              "sticky",
            ].map((value) => ({
              label: value,
              value,
            }))}
            onChange={(value) =>
              updateSimpleStyle("position", value as BuilderStyle["position"])
            }
          />

          <TextControl
            label="Z-Index"
            type="number"
            value={String(node.styles.zIndex ?? "")}
            onChange={(value) =>
              updateSimpleStyle(
                "zIndex",
                value === "" ? undefined : Number(value),
              )
            }
          />
        </ControlGroup>



        <ControlGroup title="Transform">
          {renderStyleStateControl("transform")}
          {(
            [
              ["rotateZ", "Rotate"],
              ["scaleX", "Scale X"],
              ["scaleY", "Scale Y"],
              ["skewX", "Skew X"],
              ["skewY", "Skew Y"],
            ] as const
          ).map(([key, label]) => (
            <TextControl
              key={key}
              label={label}
              type="number"
              value={String(transform[key] ?? "")}
              onChange={(value) => updateTransform(key, value === "" ? undefined : Number(value))}
            />
          ))}

          <UnitControl
            label="Offset X"
            value={String(transform.translateX || "0px")}
            onChange={(value) => updateTransform("translateX", value)}
            allowAuto={false}
          />

          <UnitControl
            label="Offset Y"
            value={String(transform.translateY || "0px")}
            onChange={(value) => updateTransform("translateY", value)}
            allowAuto={false}
          />

          <SegmentedControl
            label="Flip Horizontal"
            value={Number(transform.scaleX) === -1 ? "on" : "off"}
            options={[{ label: "Off", value: "off" }, { label: "On", value: "on" }]}
            onChange={(value) => updateTransform("scaleX", value === "on" ? -1 : 1)}
          />
          <SegmentedControl
            label="Flip Vertical"
            value={Number(transform.scaleY) === -1 ? "on" : "off"}
            options={[{ label: "Off", value: "off" }, { label: "On", value: "on" }]}
            onChange={(value) => updateTransform("scaleY", value === "on" ? -1 : 1)}
          />
        </ControlGroup>

        <ControlGroup title="Motion Effects">
          <SelectControl
            label="Entrance Animation"
            value={String(node.styles.motion?.entranceAnimation || "none")}
            options={[
              "none",
              "fadeIn",
              "fadeInUp",
              "fadeInDown",
              "fadeInLeft",
              "fadeInRight",
              "zoomIn",
              "zoomOut",
              "slideInUp",
              "slideInDown",
              "bounce",
            ].map((value) => ({
              label: value,
              value,
            }))}
            onChange={(value) =>
              updateSimpleStyle("motion", {
                ...(node.styles.motion || {}),
                entranceAnimation: value,
              })
            }
          />

          <Field label="Scrolling Effects">
            <input
              type="checkbox"
              checked={Boolean(node.styles.motion?.scrollEffects)}
              onChange={(event) =>
                updateSimpleStyle("motion", {
                  ...(node.styles.motion || {}),
                  scrollEffects: event.target.checked,
                })
              }
            />
          </Field>
          <Field label="Mouse Effects">
            <input
              type="checkbox"
              checked={Boolean(node.styles.motion?.mouseEffects)}
              onChange={(event) =>
                updateSimpleStyle("motion", {
                  ...(node.styles.motion || {}),
                  mouseEffects: event.target.checked,
                })
              }
            />
          </Field>

          <SelectControl
            label="Sticky"
            value={
              node.styles.motion?.sticky
                ? node.styles.motion.stickyPosition || "top"
                : "none"
            }
            options={[
              { label: "None", value: "none" },
              { label: "Top", value: "top" },
              { label: "Bottom", value: "bottom" },
            ]}
            onChange={(value) =>
              updateSimpleStyle("motion", {
                ...(node.styles.motion || {}),
                sticky: value !== "none",
                stickyPosition:
                  value === "top" || value === "bottom" ? value : undefined,
              })
            }
          />
          {node.styles.motion?.sticky ? (
            <TextControl
              label="Sticky Offset (px)"
              type="number"
              value={String(node.styles.motion.stickyOffset ?? 0)}
              onChange={(value) =>
                updateSimpleStyle("motion", {
                  ...(node.styles.motion || {}),
                  stickyOffset: Math.max(0, Number(value) || 0),
                })
              }
            />
          ) : null}
        </ControlGroup>

        <ControlGroup title="Visibility">
          <SelectControl
            label="Visibility"
            value={String(node.advanced?.displayCondition || "always")}
            options={[
              { label: "Always Show", value: "always" },
              { label: "Always Hide", value: "hidden" },
            ]}
            onChange={(value) => updateAdvanced("displayCondition", value)}
          />
        </ControlGroup>



        <ControlGroup title="Responsive">
          {(
            [
              ["hideOnDesktop", "Hide on Desktop"],
              ["hideOnTablet", "Hide on Tablet"],
              ["hideOnMobile", "Hide on Mobile"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <input
                type="checkbox"
                checked={Boolean(node.advanced?.[key])}
                onChange={(event) => updateAdvanced(key, event.target.checked)}
              />
            </Field>
          ))}
        </ControlGroup>

        <ControlGroup title="Mask">
          <Field label="Enable Mask">
            <input
              type="checkbox"
              checked={Boolean(node.styles.mask?.enabled)}
              onChange={(event) =>
                updateSimpleStyle("mask", {
                  ...(node.styles.mask || {}),
                  enabled: event.target.checked,
                })
              }
            />
          </Field>
          {node.styles.mask?.enabled ? (
            <>
              <SelectControl
                label="Shape"
                value={String(node.styles.mask.shape || "circle")}
                options={[
                  "circle",
                  "ellipse",
                  "rounded",
                  "triangle",
                  "triangle-down",
                  "diamond",
                  "pentagon",
                  "hexagon",
                  "heptagon",
                  "octagon",
                  "parallelogram",
                  "trapezoid",
                  "cross",
                  "heart",
                  "chevron",
                  "arrow",
                  "star",
                  "plus",
                ].map((value) => ({ label: value, value }))}
                onChange={(value) =>
                  updateSimpleStyle("mask", { ...node.styles.mask, shape: value })
                }
              />
              <SelectControl
                label="Size"
                value={String(node.styles.mask.size || "fit")}
                options={["fit", "cover", "contain"].map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={(value) =>
                  updateSimpleStyle("mask", { ...node.styles.mask, size: value })
                }
              />
              <SelectControl
                label="Position"
                value={String(node.styles.mask.position || "center center")}
                options={["center center", "left top", "right top", "left bottom", "right bottom"].map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={(value) =>
                  updateSimpleStyle("mask", { ...node.styles.mask, position: value })
                }
              />
            </>
          ) : null}
        </ControlGroup>

        <ControlGroup title="Attributes">
          <TextControl
            label="HTML ID"
            value={String(node.advanced?.cssId || "")}
            onChange={(value) => updateAdvanced("cssId", value)}
            placeholder="my-element-id"
          />

          <TextControl
            label="CSS Classes"
            value={String(node.advanced?.cssClasses || "")}
            onChange={(value) => updateAdvanced("cssClasses", value)}
            placeholder="class-one class-two"
          />

          <Field label="Custom Attributes (name|value, one per line)">
            <textarea
              rows={6}
              value={Object.entries(node.advanced?.attributes || {})
                .map(([name, value]) => `${name}|${value}`)
                .join("\n")}
              placeholder={"aria-label|Description\nrole|region"}
              onChange={(event) => {
                const attributes = Object.fromEntries(
                  event.target.value
                    .split("\n")
                    .map((line) => line.split("|", 2))
                    .filter(([name]) => Boolean(name?.trim()))
                    .map(([name, value]) => [name.trim(), (value || "").trim()]),
                );
                updateAdvanced("attributes", attributes);
              }}
              style={{
                ...CONTROL_STYLE,
                fontFamily: "monospace",
              }}
            />
          </Field>
        </ControlGroup>

        <ControlGroup title="Custom CSS">
          <Field label="Element CSS">
            <textarea
              rows={10}
              value={String(
                node.advanced?.customCss || node.styles.customCss || "",
              )}
              onChange={(event) =>
                updateAdvanced("customCss", event.target.value)
              }
              placeholder={"selector {\n  color: red;\n  margin: 10px;\n}"}
              style={{
                ...CONTROL_STYLE,
                fontFamily: "monospace",
                minHeight: 150,
              }}
            />
          </Field>
          <p className={styles.mutedText}>
            Custom CSS is saved with this element. It is not executed in this
            editor preview.
          </p>
        </ControlGroup>

      </>
    );
  };

  // CONNECT_BUILDER_DYNAMIC_BINDINGS_V1
  const showGlobalSiteShellPreview =
    target.kind !== "header" && target.kind !== "footer";

  const renderGlobalTemplatePreview = (
    label: "Header" | "Footer",
    template: GlobalTemplatePreview | null,
  ) => {
    if (!showGlobalSiteShellPreview) return null;

    const isHeader = label === "Header";
    const kind = label.toLowerCase();
    const nodes = template?.root ?? [];
    const statusText = currentGlobalTemplatePreviews?.error
      ? `Preview unavailable: ${currentGlobalTemplatePreviews.error}`
      : template
        ? "Published"
        : currentGlobalTemplatePreviews
          ? "No matching published template · theme fallback"
          : globalPreviewPath
            ? "Loading published template…"
            : "Resolving page URL…";
    const templateId = template?.documentKey.startsWith(`${kind}:`)
      ? template.documentKey.slice(kind.length + 1)
      : "";
    const editHref = templateId
      ? `/admin/appearance/${kind}-builder?id=${encodeURIComponent(templateId)}`
      : `/admin/appearance/${kind}-builder`;
    const previewPath = globalPreviewPath || "/";
    const stickyHeaderNode = isHeader
      ? nodes.find((node) => getNodeInlineStyle(node, device).position === "sticky")
      : undefined;
    const stickyHeaderStyle = stickyHeaderNode
      ? getNodeInlineStyle(stickyHeaderNode, device)
      : {};

    return (
      <div
        className={styles.globalTemplatePreview}
        data-global-template-preview={label.toLowerCase()}
        style={{
          position: stickyHeaderNode ? "sticky" : "relative",
          top: stickyHeaderNode ? stickyHeaderStyle.top ?? "0px" : undefined,
          bottom: stickyHeaderNode ? stickyHeaderStyle.bottom : undefined,
          zIndex: stickyHeaderNode ? Number(stickyHeaderStyle.zIndex ?? 1000) : undefined,
          width: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          margin: isHeader ? "0 0 12px" : "12px 0 0",
          border: "1px dashed #94a3b8",
          background: "#ffffff",
          overflow: "visible",
        }}
      >
        <div
          style={{
            position: "relative",
            zIndex: 5,
            minHeight: 22,
            padding: "4px 9px",
            boxSizing: "border-box",
            background: "#eff6ff",
            color: "#1d4ed8",
            borderBottom: "1px dashed #bfdbfe",
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: ".04em",
            textTransform: "uppercase",
          }}
        >
          Global {label} · {template?.title || "Theme"} · {statusText} · Click to edit
        </div>

        {template ? (
          <div
            style={{
              width: "100%",
              minWidth: 0,
              boxSizing: "border-box",
              pointerEvents: "none",
            }}
          >
            {nodes.map((node) => (
              <PreviewNode
                key={`${label.toLowerCase()}-${node.id}`}
                node={node}
                device={device}
              />
            ))}
          </div>
        ) : currentGlobalTemplatePreviews ? (
          <div style={{ pointerEvents: "none" }}>
            <PublicThemeRenderer pathname={previewPath}>
              {isHeader ? <PublicHeader /> : <PublicFooter />}
            </PublicThemeRenderer>
          </div>
        ) : (
          <div style={{ padding: 12, color: "#64748b", fontSize: 12 }}>
            Loading the page-specific {label.toLowerCase()} preview…
          </div>
        )}
        <Link
          className={styles.globalTemplatePreviewAction}
          href={editHref}
          aria-label={template ? `Edit ${label} template: ${template.title}` : `Open ${label} Builder`}
          title={template ? `Edit ${label} template` : `Open ${label} Builder`}
        />
      </div>
    );
  };

  if (loading) {
    return (
      <div className={styles.loadingPage}>
        <Loader2 className={styles.spin} size={28} />
        Loading Builder...
      </div>
    );
  }

  return (
    <BuilderGlobalColorsContext.Provider value={globalStyles.colors}>
      <DndContext
        sensors={sensors}
      // BUILDER_NESTED_COLLISION_V4
      collisionDetection={(args) => {
        const pointerHits = pointerWithin(args);
        const collisions = pointerHits.length ? pointerHits : rectIntersection(args);
        if (!collisions.length) return [];

        const layoutTypes = new Set(["section", "inner-section", "container", "row", "column", "grid", "sidebar"]);
        const activeNodeId = String(
          args.active.data.current?.nodeId ?? args.active.id,
        ).replace(/^navigator:/, "");

        const targetFor = (collision: (typeof collisions)[number]) =>
          args.droppableContainers.find((item) => item.id === collision.id);
        const dataFor = (collision: (typeof collisions)[number]) =>
          targetFor(collision)?.data.current;
        const areaFor = (collision: (typeof collisions)[number]) => {
          const rect = targetFor(collision)?.rect.current;
          return rect ? rect.width * rect.height : Number.MAX_SAFE_INTEGER;
        };
        const smallest = (items: typeof collisions) =>
          items.slice().sort((a, b) => areaFor(a) - areaFor(b))[0];

        // 1) A layout node dropped over a node with the same parent is a
        // sibling reorder. Resolve this before nested DropAreas so a Section
        // cannot accidentally be inserted inside the Section below it.
        const activeNode = findNode(layout.root, activeNodeId);
        const activeParentId = findParent(layout.root, activeNodeId) ?? null;
        const siblingLayoutHits = activeNode && layoutTypes.has(activeNode.type)
          ? collisions.filter((collision) => {
              const data = dataFor(collision);
              if (data?.kind !== "node") return false;
              const targetId = String(data.nodeId ?? "");
              if (!targetId || targetId === activeNodeId) return false;
              const targetNode = findNode(layout.root, targetId);
              return Boolean(
                targetNode &&
                layoutTypes.has(targetNode.type) &&
                (findParent(layout.root, targetId) ?? null) === activeParentId,
              );
            })
          : [];
        if (siblingLayoutHits.length) return [smallest(siblingLayoutHits)];

        // 2) Over a widget: insert/reorder relative to that exact widget.
        const widgetHits = collisions.filter((collision) => {
          const data = dataFor(collision);
          return data?.kind === "node" &&
            String(data.nodeId ?? "") !== activeNodeId &&
            typeof data.nodeType === "string" &&
            !layoutTypes.has(data.nodeType);
        });
        if (widgetHits.length) return [smallest(widgetHits)];

        // 3) In empty layout space: use the smallest (deepest) nested DropArea.
        const containerHits = collisions.filter(
          (collision) => dataFor(collision)?.kind === "container",
        );
        if (containerHits.length) return [smallest(containerHits)];

        // 4) On a layout outline: allow dropping into that Section/Container/Grid.
        const layoutHits = collisions.filter((collision) => {
          const data = dataFor(collision);
          return data?.kind === "node" &&
            String(data.nodeId ?? "") !== activeNodeId &&
            typeof data.nodeType === "string" &&
            layoutTypes.has(data.nodeType);
        });
        if (layoutHits.length) return [smallest(layoutHits)];

        return [];
      }}
      onDragEnd={handleDragEnd}
    >
        <main
          className={[
            styles.builder,
            target.kind === "header" || target.kind === "footer"
              ? styles.builderInsideAdmin
              : "",
            previewMode ? styles.previewMode : "",
          ].filter(Boolean).join(" ")}
          style={globalStyleVariables(globalStyles)}
        >
        <datalist id="builder-google-fonts">
          {GOOGLE_FONT_FAMILIES.map((family) => (
            <option key={family} value={family} />
          ))}
        </datalist>
        <datalist id="builder-link-targets">
          {linkSuggestions.map((suggestion) => (
            <option
              key={`${suggestion.value}-${suggestion.label}`}
              value={suggestion.value}
              label={suggestion.label}
            />
          ))}
        </datalist>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <Link href={target.kind === "header" ? "/admin/appearance/header-builder" : target.kind === "footer" ? "/admin/appearance/footer-builder" : "/admin/builder"} className={styles.backButton}>
              <ArrowLeft size={17} />
            </Link>

            <div className={styles.documentInfo}>
              <input
                aria-label="Document title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={styles.titleInput}
              />

              <span className={styles.documentStatus}>
                {status === "PUBLISHED" ? "Published" : "Draft"}
              </span>
            </div>
            {target.kind === "page" ? (
              <label className={styles.pageSwitcher}>
                <span className={styles.pageSwitcherLabel}>Edit Page</span>
                <select
                  aria-label="Switch page in Builder"
                  className={styles.pageSwitcherSelect}
                  value={target.id || ""}
                  onChange={(event) => {
                    const nextId = event.target.value;
                    if (nextId && nextId !== target.id) {
                      window.location.assign(`/admin/builder/pages/${encodeURIComponent(nextId)}`);
                    }
                  }}
                >
                  {target.id && !builderPages.some((page) => page.id === target.id) ? (
                    <option value={target.id}>{title || "Current page"}</option>
                  ) : null}
                  {builderPages.map((page) => (
                    <option key={page.id} value={page.id}>
                      {page.title} {page.status === "PUBLISHED" ? "· Published" : page.status === "REVIEW" ? "· Review" : "· Draft"}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          <div className={styles.deviceControls}>
            <button
              type="button"
              className={device === "desktop" ? styles.deviceActive : ""}
              onClick={() => setDevice("desktop")}
              aria-label="Desktop preview"
              aria-pressed={device === "desktop"}
              title="Desktop"
            >
              <Monitor size={17} />
            </button>

            <button
              type="button"
              className={device === "tablet" ? styles.deviceActive : ""}
              onClick={() => setDevice("tablet")}
              aria-label="Tablet preview"
              aria-pressed={device === "tablet"}
              title="Tablet"
            >
              <Tablet size={17} />
            </button>

            <button
              type="button"
              className={device === "mobile" ? styles.deviceActive : ""}
              onClick={() => setDevice("mobile")}
              aria-label="Mobile preview"
              aria-pressed={device === "mobile"}
              title="Mobile"
            >
              <Smartphone size={17} />
            </button>
          </div>

          <div className={styles.topbarActions}>
            <button
              type="button"
              className={styles.previewButton}
              onClick={() => {
                setMessage("");
                setPreviewMode((current) => !current);
              }}
              aria-pressed={previewMode}
              title={previewMode ? "Exit canvas preview" : "Canvas preview"}
            >
              {previewMode ? <EyeOff size={16} /> : <Eye size={16} />}
              {previewMode ? "Exit Preview" : "Preview"}
            </button>

            <button
              type="button"
              className={styles.previewButton}
              disabled={
                status !== "PUBLISHED" ||
                publicViewTarget?.key !== publicViewKey ||
                !publicViewTarget.path ||
                publicViewTarget.status !== "PUBLISHED"
              }
              onClick={() => {
                if (
                  status !== "PUBLISHED" ||
                  publicViewTarget?.key !== publicViewKey ||
                  !publicViewTarget.path ||
                  publicViewTarget.status !== "PUBLISHED"
                ) {
                  return;
                }
                window.open(publicViewTarget.path, "_blank", "noopener,noreferrer");
              }}
              aria-label="Open published public view"
              title={
                status !== "PUBLISHED"
                  ? "Publish the builder document before opening the public view"
                  : publicViewTarget?.status !== "PUBLISHED"
                    ? "Publish the page or post before opening the public view"
                    : "Open the published page in a new tab"
              }
            >
              <Eye size={16} />
              Public View
            </button>

            <button
              type="button"
              className={styles.previewButton}
              onClick={() => void loadRevisions()}
              title="Revision History"
            >
              <History size={16} />
            </button>

            <button
              type="button"
              className={styles.previewButton}
              onClick={exportDocument}
              title="Export JSON"
            >
              <Download size={16} />
            </button>

            <label
              className={styles.previewButton}
              title="Import JSON"
              style={{ cursor: "pointer" }}
            >
              <FileUp size={16} />
              <input
                type="file"
                accept=".json,application/json"
                hidden
                disabled={importing}
                onChange={importDocument}
              />
            </label>

            <button
              type="button"
              className={styles.previewButton}
              onClick={undo}
              disabled={historyIndex <= 0}
              title="Undo"
            >
              <Undo2 size={16} />
            </button>

            <button
              type="button"
              className={styles.previewButton}
              onClick={redo}
              disabled={historyIndex >= history.length - 1}
              title="Redo"
            >
              <Redo2 size={16} />
            </button>

            <button
              type="button"
              className={styles.saveButton}
              onClick={() => void saveDocument("DRAFT")}
              disabled={saving}
            >
              {saving ? (
                <Loader2 size={16} className={styles.spin} />
              ) : (
                <Save size={16} />
              )}
              Save Draft
            </button>

            <button
              type="button"
              className={styles.publishButton}
              onClick={() => void saveDocument("PUBLISHED")}
              disabled={saving}
            >
              <Upload size={16} />
              Publish
            </button>
          </div>
        </header>

        {(error || message) && (
          <div
            className={error ? styles.errorBanner : styles.messageBanner}
            role={error ? "alert" : "status"}
          >
            {error || message}
          </div>
        )}

        <div className={styles.workspace}>
          <aside className={styles.leftPanel}>
            {activePanel === "settings" && selectedNode ? (
              <div className={styles.inspectorHeader}>
                <button type="button" onClick={() => setActivePanel("widgets")} aria-label="Back to Elements" title="Back to Elements">
                  <ArrowLeft size={16} />
                </button>
                <div><span>EDIT ELEMENT</span><strong>{selectedNode.label}</strong></div>
              </div>
            ) : null}
            {!(activePanel === "settings" && selectedNode) ? (
            <div className={styles.panelTabs}>
              <button
                type="button"
                className={
                  activePanel === "widgets" ? styles.panelTabActive : ""
                }
                onClick={() => setActivePanel("widgets")}
              >
                <Plus size={16} />
                Elements
              </button>

              <button
                type="button"
                className={
                  activePanel === "navigator" ? styles.panelTabActive : ""
                }
                onClick={() => setActivePanel("navigator")}
              >
                <Layers size={16} />
                Structure
              </button>

              <button
                type="button"
                className={
                  activePanel === "settings" ? styles.panelTabActive : ""
                }
                onClick={() => setActivePanel("settings")}
              >
                <Settings2 size={16} />
                Site Settings
              </button>
            </div>
            ) : null}

            {activePanel === "widgets" && (
              <div className={styles.widgetPanel}>
                <div className={styles.panelHeading}>Elements</div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    borderBottom: "1px solid #e2e8f0",
                    marginBottom: 14,
                  }}
                >
                  {(["widgets", "globals", "yoast"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setElementTab(tab)}
                      style={{
                        padding: "12px 4px",
                        border: 0,
                        borderBottom:
                          elementTab === tab
                            ? "2px solid #3984e8"
                            : "2px solid transparent",
                        background: "transparent",
                        fontWeight: elementTab === tab ? 700 : 400,
                        cursor: "pointer",
                      }}
                    >
                      {tab === "yoast"
                        ? "SEO"
                        : tab === "globals"
                          ? "Globals"
                          : "Widgets"}
                    </button>
                  ))}
                </div>

                {elementTab === "widgets" && (
                  <>
                    <div className={styles.widgetSearch}>
                      <Search size={15} />
                      <input
                        value={widgetSearch}
                        onChange={(event) =>
                          setWidgetSearch(event.target.value)
                        }
                        placeholder="Search elements..."
                      />
                    </div>

                    {widgetGroups.map((group) => (
                      <section
                        className={styles.widgetGroup}
                        key={group.category}
                      >
                        <h3>{group.category}</h3>

                        <div className={styles.widgetGrid}>
                          {group.widgets.map((widget) => (
                            <PaletteWidget
                              key={widget.type}
                              widget={widget}
                              onAdd={() => {
                                if (widget.type === "section") {
                                  const selectedRoot = selectedId
                                    ? layout.root.find((rootNode) => getAllNodeIds([rootNode]).includes(selectedId))
                                    : null;
                                  const selectedRootIndex = selectedRoot
                                    ? layout.root.findIndex((rootNode) => rootNode.id === selectedRoot.id)
                                    : -1;
                                  addSection(selectedRootIndex >= 0 ? selectedRootIndex + 1 : undefined);
                                } else {
                                  addWidget(widget.type);
                                }
                              }}
                            />
                          ))}
                        </div>
                      </section>
                    ))}

                    {widgetGroups.length === 0 && (
                      <p className={styles.mutedText}>No elements found.</p>
                    )}
                  </>
                )}

                {elementTab === "globals" && (
                  <div className={styles.settingsPanel}>
                    <ControlGroup title="Global Colors" defaultOpen>
                      {globalStyles.colors.map((color) => (
                        <div key={color.id} className={styles.globalTokenRow}>
                          <Field label="Token Name">
                            <input value={color.name} onChange={(event) => setGlobalColorName(color.id, event.target.value)} style={CONTROL_STYLE} />
                          </Field>
                          <ColorControl
                            label="Color Value"
                            value={color.value}
                            onChange={(value) => setGlobalColor(color.id, value)}
                            allowGlobalTokens={false}
                          />
                          <button type="button" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={() => deleteGlobalColor(color.id)} aria-label={`Delete ${color.name} global color`}>
                            <Trash2 size={14} /> Remove Token
                          </button>
                        </div>
                      ))}
                      <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={addGlobalColor}>+ Add Global Color</button>
                    </ControlGroup>

                    <ControlGroup title="Global Typography">
                      {globalStyles.fonts.map((font) => (
                        <div key={font.id} className={styles.globalTokenRow}>
                          <Field label="Token Name">
                            <input value={font.name} onChange={(event) => setGlobalFontDetails(font.id, { name: event.target.value })} style={CONTROL_STYLE} />
                          </Field>
                          <Field label="Font Family">
                            <input
                              value={font.family}
                              list="builder-google-fonts"
                              onChange={(event) => setGlobalFont(font.id, event.target.value)}
                              style={CONTROL_STYLE}
                            />
                          </Field>
                          <TextControl label="Weight" value={String(font.weight || "400")} onChange={(value) => setGlobalFontDetails(font.id, { weight: value })} />
                          <UnitControl label="Font Size" value={String(font.size || "16px")} onChange={(value) => setGlobalFontDetails(font.id, { size: value })} allowAuto={false} />
                          <TextControl label="Line Height" value={String(font.lineHeight || "1.5")} onChange={(value) => setGlobalFontDetails(font.id, { lineHeight: value })} />
                          <button type="button" style={{ ...BUTTON_STYLE, color: "#b42318" }} onClick={() => deleteGlobalFont(font.id)} aria-label={`Delete ${font.name} global font`}>
                            <Trash2 size={14} /> Remove Token
                          </button>
                        </div>
                      ))}
                      <button type="button" style={{ ...BUTTON_STYLE, width: "100%" }} onClick={addGlobalFont}>+ Add Global Typography</button>
                    </ControlGroup>

                    <ControlGroup title="Theme Defaults">
                      <UnitControl
                        label="Container Width"
                        value={String(settings.containerWidth || "1200px")}
                        onChange={(value) => updateSetting("containerWidth", value)}
                      />

                      <UnitControl
                        label="Default Widget Gap"
                        value={String(settings.defaultWidgetGap || "10px")}
                        onChange={(value) => updateSetting("defaultWidgetGap", value)}
                      />

                      <UnitControl
                        label="Default Section Padding"
                        value={String(settings.defaultSectionPadding || "20px")}
                        onChange={(value) => updateSetting("defaultSectionPadding", value)}
                      />
                    </ControlGroup>

                    <ControlGroup title="Site-wide Design System">
                      <p className={styles.globalStylesHelp}>Save the current color and font tokens for every page, post, header, footer and template builder.</p>
                      <button type="button" className={styles.globalStylesSaveButton} onClick={() => void saveGlobalStylesToSite()} disabled={saving}>
                        {saving ? <Loader2 size={14} className={styles.spin} /> : <Save size={14} />}
                        Save as Site Global Styles
                      </button>
                      <Link href="/admin/builder/global-styles" className={styles.globalStylesManageLink}>Manage Global Design System</Link>
                    </ControlGroup>
                  </div>
                )}

                {elementTab === "yoast" && (
                  <div className={styles.settingsPanel}>
                    <ControlGroup title="SEO" defaultOpen>
                      <TextControl
                        label="SEO Title"
                        value={String(settings.seoTitle || "")}
                        onChange={(value) => updateSetting("seoTitle", value)}
                      />

                      <Field label="Meta Description">
                        <textarea
                          rows={5}
                          value={String(settings.metaDescription || "")}
                          onChange={(event) =>
                            updateSetting("metaDescription", event.target.value)
                          }
                          style={CONTROL_STYLE}
                        />
                      </Field>

                      <TextControl
                        label="Focus Keyphrase"
                        value={String(settings.focusKeyphrase || "")}
                        onChange={(value) =>
                          updateSetting("focusKeyphrase", value)
                        }
                      />
                    </ControlGroup>
                  </div>
                )}
              </div>
            )}

            {activePanel === "navigator" && (
              <div className={styles.navigatorPanel}>
                <div className={styles.panelHeading}>Structure</div>

                {layout.root.length === 0 ? (
                  <p className={styles.mutedText}>No elements added yet.</p>
                ) : (
                  <SortableContext
                    items={layout.root.map((node) => `navigator:${node.id}`)}
                    strategy={verticalListSortingStrategy}
                  >
                    {layout.root.map((node) => (
                      <NavigatorNode
                        key={node.id}
                        node={node}
                        depth={0}
                        selectedId={selectedId}
                        onSelect={(id) => {
                          const selected = findNode(layout.root, id);

                          setSelectedId(id);
                          setActivePanel("settings");
                          setInspectorTab(
                            selected && LAYOUT_TYPES.has(selected.type)
                              ? "layout"
                              : "content",
                          );
                        }}
                        onDelete={deleteNode}
                          
                        onDuplicate={duplicateNode}
                        onToggleEnabled={toggleNodeEnabled}
                        onToggleLocked={toggleNodeLocked}
                        onRename={renameNode}
                      />
                    ))}
                  </SortableContext>
                )}
              </div>
            )}

            {activePanel === "settings" && (
              <div className={styles.settingsPanel}>
                <div className={styles.panelHeading}>
                  {selectedNode ? selectedNode.label : "Document Settings"}
                </div>

                {selectedNode ? (
                  <>
                    {device !== "desktop" ? (
                      <button
                        type="button"
                        className={styles.deviceOverrideReset}
                        disabled={!hasResponsiveOverrides(selectedNode, device)}
                        onClick={resetSelectedDeviceOverrides}
                        title={`Reset this element's ${device} overrides to Desktop`}
                      >
                        <RotateCcw size={13} />
                        Reset {device} overrides
                      </button>
                    ) : null}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${inspectorTabs.length}, minmax(0, 1fr))`,
                        borderBottom: "1px solid #e2e8f0",
                        marginBottom: 14,
                      }}
                    >
                      {inspectorTabs.map((tab) => (
                        <button
                          type="button"
                          key={tab}
                          onClick={() => setInspectorTab(tab)}
                          style={{
                            padding: "12px 3px",
                            border: 0,
                            borderBottom:
                              activeInspectorTab === tab
                                ? "2px solid #3984e8"
                                : "2px solid transparent",
                            background: "transparent",
                            fontSize: 12,
                            fontWeight: activeInspectorTab === tab ? 700 : 400,
                            textTransform: "capitalize",
                            cursor: "pointer",
                          }}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    {selectedNode.type === "lead-generation-form" ? (
                      <>
                        {activeInspectorTab === "content" ? (
                          <p style={{ margin: "8px 0", color: "#64748b", fontSize: 12, lineHeight: 1.6 }}>
                            This widget uses the Connect Lead Generation plugin. Manage its fields, City source, Connection Type options and thank-you redirect in Admin → Lead Generation.
                          </p>
                        ) : null}
                        {activeInspectorTab === "advanced" ? renderAdvancedPanel() : null}
                      </>
                    ) : selectedNode.type === "form" ? (
                      <>
                        <BuilderFormControls
                          formId={String(selectedNode.props.formId || "")}
                          forms={builderForms}
                          formsLoaded={builderFormsLoaded}
                          formsError={builderFormsError}
                          globalColors={globalStyles.colors}
                          globalFonts={globalStyles.fonts}
                          activeTab={activeInspectorTab}
                          onFormChange={(formId) => {
                            updateProps("formId", formId);
                            if (!formId) setBuilderFormPreview(null);
                          }}
                          onPreviewChange={updateBuilderFormPreview}
                          onSaved={() => setBuilderFormsRefreshKey((current) => current + 1)}
                        />
                        {activeInspectorTab === "advanced" ? renderAdvancedPanel() : null}
                      </>
                    ) : (
                      <>
                        {activeInspectorTab === "content" && renderContentPanel()}

                        {isLayoutNode &&
                          activeInspectorTab === "layout" &&
                          renderLayoutPanel()}

                        {activeInspectorTab === "style" && renderStylePanel()}

                        {activeInspectorTab === "advanced" && renderAdvancedPanel()}
                      </>
                    )}

                    <button
                      type="button"
                      className={styles.deleteSelected}
                      onClick={() => deleteNode(selectedNode.id)}
                    >
                      <Trash2 size={15} />
                      Delete Element
                    </button>
                  </>
                ) : (
                  <>
                    <ControlGroup title="Document Settings">
                      <TextControl
                        label="Document Title"
                        value={title}
                        onChange={setTitle}
                      />

                      <SelectControl
                        label="Content Width"
                        value={String(settings.contentWidth || "boxed")}
                        options={[
                          { label: "Boxed", value: "boxed" },
                          { label: "Full Width", value: "full" },
                        ]}
                        onChange={(value) =>
                          updateSetting("contentWidth", value)
                        }
                      />

                      <UnitControl
                        label="Container Width"
                        value={String(settings.containerWidth || "1200px")}
                        onChange={(value) => updateSetting("containerWidth", value)}
                      />
                    </ControlGroup>

                    <p className={styles.mutedText}>
                      Select a container, section or widget on the canvas to
                      edit its controls.
                    </p>
                  </>
                )}
              </div>
            )}
          </aside>

          <section className={styles.canvasArea}>
            <div className={styles.canvasTopbar}>
              <span>{KIND_LABELS[target.kind]} Editor</span>
              <div className={styles.canvasZoomControls} role="group" aria-label="Canvas zoom controls">
                <button
                  type="button"
                  className={styles.canvasZoomButton}
                  aria-label="Zoom out"
                  title="Zoom out by 10%"
                  onClick={() => {
                    setCanvasZoomMode("manual");
                    setCanvasFitScale((current) => Math.max(0.25, Math.round((current - 0.1) * 100) / 100));
                  }}
                >
                  <Minus size={13} aria-hidden="true" />
                </button>
                <span className={styles.canvasZoomValue} aria-live="polite">{Math.round(canvasFitScale * 100)}%</span>
                <button
                  type="button"
                  className={styles.canvasZoomButton}
                  aria-label="Zoom in"
                  title="Zoom in by 10%"
                  onClick={() => {
                    setCanvasZoomMode("manual");
                    setCanvasFitScale((current) => Math.min(1.5, Math.round((current + 0.1) * 100) / 100));
                  }}
                >
                  <Plus size={13} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={styles.canvasZoomFitButton}
                  title="Fit canvas to editor width"
                  onClick={() => {
                    const scrollElement = canvasScrollRef.current;
                    if (!scrollElement) return;
                    const computed = window.getComputedStyle(scrollElement);
                    const horizontalPadding =
                      (Number.parseFloat(computed.paddingLeft) || 0) +
                      (Number.parseFloat(computed.paddingRight) || 0);
                    const parentWidth = scrollElement.parentElement?.getBoundingClientRect().width || 0;
                    const measuredWidth = Math.max(
                      scrollElement.clientWidth || 0,
                      scrollElement.getBoundingClientRect().width || 0,
                      parentWidth,
                    );
                    const availableWidth = measuredWidth - horizontalPadding;
                    if (!Number.isFinite(availableWidth) || availableWidth < 240) return;
                    setCanvasZoomMode("fit");
                    setCanvasFitScale(Math.max(0.25, Math.min(1, availableWidth / canvasBaseWidth)));
                  }}
                >
                  Fit
                </button>
              </div>
            </div>

            <div ref={canvasScrollRef} className={styles.canvasScroll}>
              <div
                className={`${styles.canvas} ${
                  device === "tablet"
                    ? styles.canvasTablet
                    : device === "mobile"
                      ? styles.canvasMobile
                      : ""
                }`}
                style={{
                  width: `${canvasBaseWidth}px`,
                  maxWidth: "none",
                  zoom: canvasFitScale,
                }}
                data-builder-canvas-width={canvasBaseWidth}
                data-builder-canvas-scale={canvasFitScale.toFixed(3)}
              >
                {renderGlobalTemplatePreview("Header", currentGlobalTemplatePreviews?.header || null)}

                <DropArea id="root" className={styles.canvasElements}>
                  {layout.root.length === 0 ? (
                    <div className={`${styles.emptyCanvas} ${styles.emptyCanvasDropzone}`}>
                      <span className={styles.emptyCanvasEyebrow}>START BUILDING</span>
                      <button
                        type="button"
                        className={`${styles.canvasAddSectionButton} ${styles.canvasAddSectionButtonLarge}`}
                        title="Add a Section"
                        aria-label="Add a Section"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          addSection();
                        }}
                      >
                        <span className={styles.canvasAddSectionIcon}>
                          <Plus size={21} aria-hidden="true" />
                        </span>
                        <span>Add Section</span>
                      </button>
                      <p>Choose a Flexbox or Grid structure to start your {target.kind}.</p>
                      <button
                        type="button"
                        className={styles.emptyBrowseElementsButton}
                        onClick={() => {
                          setActivePanel("widgets");
                          setElementTab("widgets");
                        }}
                      >
                        Browse Elements
                      </button>
                    </div>
                  ) : (
                    <SortableContext
                      items={layout.root.map((node) => node.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {layout.root.map((node) => (
                        <SortableCanvasNode
                          key={node.id}
                          node={node}
                          selectedId={selectedId}
                          device={device}
                          builderFormPreview={builderFormPreview}
                          onSelect={(id) => {
                            const current = findNode(layout.root, id);

                            setSelectedId(id);
                            setActivePanel("settings");
                            setInspectorTab(
                              current && LAYOUT_TYPES.has(current.type)
                                ? "layout"
                                : "content",
                            );
                          }}
                          onContextMenu={openNodeContextMenu}
                          onAddLayout={openNestedLayoutPicker}
                          onDelete={deleteNode}
                          onResizeContainers={resizeContainerPair}
                        />
                      ))}
                    </SortableContext>
                  )}
                  {layout.root.length > 0 ? (
                    <div className={styles.canvasInsertControl}>
                      <span className={styles.canvasInsertRule} aria-hidden="true" />
                      <button
                        type="button"
                        className={styles.canvasAddSectionButton}
                        title="Add a Section after the last element"
                        aria-label="Add a Section after the last element"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          addSection(layout.root.length);
                        }}
                      >
                        <span className={styles.canvasAddSectionIcon}>
                          <Plus size={14} aria-hidden="true" />
                        </span>
                        <span>Add Section</span>
                      </button>
                      <span className={styles.canvasInsertRule} aria-hidden="true" />
                    </div>
                  ) : null}
                </DropArea>

                {renderGlobalTemplatePreview("Footer", currentGlobalTemplatePreviews?.footer || null)}
              </div>
            </div>
          </section>
        </div>

        {layoutPickerContext ? (
          <BuilderStructurePicker
            targetLabel={layoutPickerContext.rootSection ? "section" : "container"}
            onClose={() => setLayoutPickerContext(null)}
            onCreate={createLayoutFromPicker}
          />
        ) : null}

        {contextMenu ? (
          <>
            <button
              type="button"
              className={styles.contextMenuBackdrop}
              aria-label="Close element context menu"
              onClick={() => setContextMenu(null)}
              onContextMenu={(event) => {
                event.preventDefault();
                setContextMenu(null);
              }}
            />
            <div
              className={styles.contextMenu}
              role="menu"
              aria-label="Element actions"
              style={{ left: contextMenu.left, top: contextMenu.top }}
              onContextMenu={(event) => event.preventDefault()}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setInspectorTab("content");
                  setContextMenu(null);
                }}
              >
                {["image", "featured-image", "site-logo"].includes(
                  findNode(layout.root, contextMenu.nodeId)?.type || "",
                )
                  ? "Edit Image"
                  : "Edit"}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const node = findNode(layout.root, contextMenu.nodeId);
                  if (node) duplicateNode(node);
                  setContextMenu(null);
                }}
              >
                Duplicate
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => copyNodeToClipboard(contextMenu.nodeId)}
              >
                Copy
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!nodeClipboard}
                onClick={pasteNode}
              >
                Paste
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!nodeClipboard}
                onClick={pasteNodeStyle}
              >
                Paste Style
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => resetNodeStyle(contextMenu.nodeId)}
              >
                Reset Style
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setActivePanel("navigator");
                  setContextMenu(null);
                }}
              >
                Structure
              </button>
              <div className={styles.contextMenuDivider} />
              <button
                type="button"
                role="menuitem"
                className={styles.contextMenuDelete}
                onClick={() => {
                  deleteNode(contextMenu.nodeId);
                  setContextMenu(null);
                }}
              >
                Delete
              </button>
            </div>
          </>
        ) : null}

        <MediaPickerModal
          open={imageUploadOpen}
          onClose={() => setImageUploadOpen(false)}
          onSelect={chooseMedia}
        />

        {iconPickerTarget ? (
          <IconPicker
            value={iconPickerTarget.value}
            initialTab={iconPickerTarget.kind === "repeaterItem" && iconPickerTarget.key === "icons" ? "social" : "all"}
            onClose={() => setIconPickerTarget(null)}
            onSelect={(iconName) => {
              const removingIcon = iconName === "";

              if (iconPickerTarget.kind === "button") {
                updatePropsValues({
                  iconName,
                  iconImage: "",
                  iconImageId: "",
                  ...(removingIcon ? { icon: "" } : {}),
                });
              } else if (iconPickerTarget.kind === "widget") {
                updatePropsValues({
                  iconName,
                  iconImage: "",
                  iconImageId: "",
                  ...(removingIcon ? { symbol: "", src: "" } : {}),
                });
              } else if (iconPickerTarget.kind === "nodeProp") {
                updatePropsValues({
                  [iconPickerTarget.key]:
                    removingIcon && iconPickerTarget.key === "submenuIndicator"
                      ? "none"
                      : iconName,
                });
              } else if (iconPickerTarget.kind === "repeaterItem" && selectedNode) {
                const entries = Array.isArray(selectedNode.props[iconPickerTarget.key])
                  ? [...(selectedNode.props[iconPickerTarget.key] as unknown[])]
                  : [];
                const current = entries[iconPickerTarget.index];
                const entry = current && typeof current === "object"
                  ? current as Record<string, unknown>
                  : {};
                entries[iconPickerTarget.index] = {
                  ...entry,
                  iconName,
                  iconImage: "",
                  iconMediaId: "",
                };
                updateProps(iconPickerTarget.key, entries);
              } else if (iconPickerTarget.kind === "slideButton" && selectedNode) {
                const slides = Array.isArray(selectedNode.props.slides)
                  ? [...(selectedNode.props.slides as unknown[])]
                  : [];
                const slideValue = slides[iconPickerTarget.slideIndex];
                const slide = slideValue && typeof slideValue === "object"
                  ? slideValue as Record<string, unknown>
                  : {};
                const buttons = Array.isArray(slide.buttons) ? [...slide.buttons] : [];
                const buttonValue = buttons[iconPickerTarget.buttonIndex];
                const button = buttonValue && typeof buttonValue === "object"
                  ? buttonValue as Record<string, unknown>
                  : {};
                buttons[iconPickerTarget.buttonIndex] = {
                  ...button,
                  iconName,
                  iconImage: "",
                  iconImageId: "",
                };
                slides[iconPickerTarget.slideIndex] = { ...slide, buttons };
                updateProps("slides", slides);
              }
              setIconPickerTarget(null);
            }}
          />
        ) : null}

        {mediaPickerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={mediaTarget === "videoFile" ? "Choose Video" : mediaTarget === "audioFile" ? "Choose Audio" : "Media Library"}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99999,
              background: "rgba(15,23,42,.65)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
            }}
          >
            <div
              style={{
                width: "min(1000px, 96vw)",
                height: "min(720px, 90vh)",
                background: "#fff",
                borderRadius: 10,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow: "0 20px 70px rgba(0,0,0,.25)",
              }}
            >
              <div
                style={{
                  padding: 18,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <strong>{mediaTarget === "videoFile" ? "Choose Video" : mediaTarget === "audioFile" ? "Choose Audio" : "Media Library"}</strong>
                  <div
                    style={{
                      fontSize: 12,
                      color: "#64748b",
                    }}
                  >
                    {mediaTarget === "videoFile" ? "Select a video from your Media Library" : mediaTarget === "audioFile" ? "Select audio from your Media Library" : "Choose media for this element"}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(false)}
                  aria-label="Close Media Library"
                  style={BUTTON_STYLE}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                style={{
                  padding: 14,
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <div className={styles.widgetSearch}>
                  <Search size={15} />

                  <input
                    value={mediaSearch}
                    onChange={(event) => setMediaSearch(event.target.value)}
                    placeholder="Search media..."
                  />
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  overflow: "auto",
                  padding: 16,
                }}
              >
                {mediaLoading ? (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      padding: 50,
                    }}
                  >
                    <Loader2 className={styles.spin} size={28} />
                  </div>
                ) : filteredMedia.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: 50,
                      color: "#64748b",
                    }}
                  >
                    No media found.
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill,minmax(145px,1fr))",
                      gap: 14,
                    }}
                  >
                    {filteredMedia.map((item) => {
                      const url = item.filePath || item.url || "";

                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => chooseMedia(item)}
                          style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: 7,
                            padding: 8,
                            background: "#fff",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <div
                            style={{
                              height: 115,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "#f1f5f9",
                              borderRadius: 5,
                              overflow: "hidden",
                            }}
                          >
                            {url && item.mimeType?.startsWith("image/") ? (
                              <img
                                src={url}
                                alt={item.altText || ""}
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "contain",
                                }}
                              />
                            ) : item.mimeType?.startsWith("video/") ? (
                              <Video size={30} />
                            ) : item.mimeType?.startsWith("audio/") ? (
                              <Music size={30} />
                            ) : (
                              <ImageIcon size={30} />
                            )}
                          </div>

                          <div
                            style={{
                              fontSize: 12,
                              marginTop: 8,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {item.originalName || item.fileName || item.id}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                style={{
                  padding: 14,
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(false)}
                  className={styles.previewButton}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {revisionOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Revision History"
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99999,
              background: "rgba(15,23,42,.65)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
            }}
          >
            <div
              style={{
                width: "min(760px, 96vw)",
                maxHeight: "85vh",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                background: "#fff",
                borderRadius: 10,
              }}
            >
              <div
                style={{
                  padding: 18,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <strong>Revision History</strong>

                <button
                  type="button"
                  onClick={() => setRevisionOpen(false)}
                  aria-label="Close revision history"
                  style={BUTTON_STYLE}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                style={{
                  overflow: "auto",
                  padding: 16,
                }}
              >
                {revisionLoading ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: 30,
                    }}
                  >
                    <Loader2 className={styles.spin} size={24} />
                  </div>
                ) : revisions.length === 0 ? (
                  <p className={styles.mutedText}>
                    No published revisions found yet.
                  </p>
                ) : (
                  revisions.map((revision) => (
                    <div
                      key={revision.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        borderBottom: "1px solid #e2e8f0",
                        padding: "12px 0",
                      }}
                    >
                      <div>
                        <strong>Revision #{revision.revisionNo}</strong>

                        <div
                          style={{
                            fontSize: 13,
                            color: "#64748b",
                          }}
                        >
                          {revision.message || revision.title}
                        </div>

                        <div
                          style={{
                            fontSize: 12,
                            color: "#94a3b8",
                          }}
                        >
                          {revision.createdAt
                            ? new Date(revision.createdAt).toLocaleString()
                            : ""}
                        </div>
                      </div>

                      <button
                        type="button"
                        className={styles.previewButton}
                        disabled={saving}
                        onClick={() => void restoreRevision(revision.id)}
                      >
                        <RotateCcw size={14} />
                        Restore
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
        </main>
      </DndContext>
    </BuilderGlobalColorsContext.Provider>
  );
}
// ELEMENTOR INDEPENDENT WIDTHS + PUBLIC LAYOUT V4 START
// ELEMENTOR SIZE CONTROLS + DIMENSION INDICATORS V5 START

// CONNECT_BUILDER_ELEMENTOR_LAYOUT_CLEANUP_V1
/* CONNECT ELEMENTOR 4.4.2 LAYOUT PARITY V1 START */
// CONNECT_BUILDER_ELEMENTOR_LAYOUT_PARITY_V2


// CONNECT_BUILDER_SELECTED_BOX_INSERTION_V1

// CONNECT_BUILDER_CANVAS_FIT_NO_SCROLL_V1
