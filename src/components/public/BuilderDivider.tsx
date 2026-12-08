import { createElement, type CSSProperties, type ReactNode } from "react";
import { themeIcons } from "./theme-icons";

type Props = {
  id?: string;
  className?: string;
  style?: CSSProperties;
  width: string;
  align: string;
  lineStyle: string;
  weight: string;
  color: string;
  gap: string;
  look: string;
  text: string;
  htmlTag: string;
  textAlign: string;
  iconName: string;
  textSpacing: string;
  textFontFamily: string;
  textFontSize: string;
  textFontWeight: string;
  textFontStyle: string;
  textLineHeight: string;
  textLetterSpacing: string;
  textTransform: string;
  textDecoration: string;
  textStrokeWidth: string;
  textStrokeColor: string;
  textShadow: string;
  iconView: string;
  iconSize: string;
  iconPadding: string;
  iconPrimaryColor: string;
  iconSecondaryColor: string;
  iconAlign: string;
  iconSpacing: string;
  iconRotate: string;
  iconBorderWidth: string;
  iconBorderRadius: string;
};

const TEXT_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6", "div", "span", "p"] as const;
const LINE_STYLES = new Set(["solid", "double", "dotted", "dashed"]);

export default function BuilderDivider({
  id,
  className,
  style,
  width,
  align,
  lineStyle,
  weight,
  color,
  gap,
  look,
  text,
  htmlTag,
  textAlign,
  iconName,
  textSpacing,
  textFontFamily,
  textFontSize,
  textFontWeight,
  textFontStyle,
  textLineHeight,
  textLetterSpacing,
  textTransform,
  textDecoration,
  textStrokeWidth,
  textStrokeColor,
  textShadow,
  iconView,
  iconSize,
  iconPadding,
  iconPrimaryColor,
  iconSecondaryColor,
  iconAlign,
  iconSpacing,
  iconRotate,
  iconBorderWidth,
  iconBorderRadius,
}: Props) {
  const alignment = align || "center";
  const justifyAlignment =
    alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start";
  const contentAlignment = textAlign || "center";
  const iconAlignment = iconAlign || "center";
  const safeLineStyle = LINE_STYLES.has(lineStyle) ? lineStyle : "solid";
  const TextTag = TEXT_TAGS.find((tag) => tag === htmlTag) || "span";
  const Icon = themeIcons[iconName];
  const dividerWidth = width || "100%";
  const dividerColor = color || "#000000";
  const dividerWeight = weight || "1px";
  const lineStyleCss: CSSProperties = {
    display: "block",
    minWidth: 0,
    flex: "1 1 0%",
    borderTop: `${dividerWeight} ${safeLineStyle} ${dividerColor}`,
  };
  const textElement = createElement(
    TextTag,
    {
      style: {
        flex: "none",
        margin: `0 ${textSpacing || "12px"}`,
        fontFamily: textFontFamily || undefined,
        fontSize: textFontSize || undefined,
        fontWeight: textFontWeight || undefined,
        fontStyle: textFontStyle as CSSProperties["fontStyle"],
        lineHeight: textLineHeight || undefined,
        letterSpacing: textLetterSpacing || undefined,
        textTransform: textTransform as CSSProperties["textTransform"],
        textDecoration: textDecoration || undefined,
        WebkitTextStroke: `${textStrokeWidth || "0px"} ${textStrokeColor || "#334155"}`,
        textShadow: textShadow || undefined,
      },
    },
    text || "Divider",
  );
  const iconElement = Icon
    ? createElement(
        "span",
        {
          style: {
            display: "inline-flex",
            flex: "none",
            alignItems: "center",
            justifyContent: "center",
            padding: iconPadding || "0px",
            margin: `0 ${iconSpacing || "12px"}`,
            color: iconView === "stacked" ? iconSecondaryColor || "#ffffff" : iconPrimaryColor || color || "#000000",
            background: iconView === "stacked" ? iconPrimaryColor || "transparent" : iconView === "framed" ? iconSecondaryColor || "transparent" : "transparent",
            border: `${iconView === "framed" ? iconBorderWidth || "1px" : "0px"} solid ${iconPrimaryColor || color || "#000000"}`,
            borderRadius: iconView === "default" ? "0px" : iconBorderRadius || "50%",
            transform: `rotate(${iconRotate || "0deg"})`,
          },
        },
        createElement(Icon, {
          size: iconSize || "16px",
          color: iconView === "stacked" ? iconSecondaryColor || "#ffffff" : iconPrimaryColor || color || "#000000",
        }),
      )
    : null;

  let content: ReactNode = null;
  if (look === "line_text") {
    content =
      contentAlignment === "left"
        ? <>{textElement}<span aria-hidden="true" style={lineStyleCss} /></>
        : contentAlignment === "right"
          ? <><span aria-hidden="true" style={lineStyleCss} />{textElement}</>
          : <><span aria-hidden="true" style={lineStyleCss} />{textElement}<span aria-hidden="true" style={lineStyleCss} /></>;
  } else if (look === "line_icon" && iconElement) {
    content =
      iconAlignment === "left"
        ? <>{iconElement}<span aria-hidden="true" style={lineStyleCss} /></>
        : iconAlignment === "right"
          ? <><span aria-hidden="true" style={lineStyleCss} />{iconElement}</>
          : <><span aria-hidden="true" style={lineStyleCss} />{iconElement}<span aria-hidden="true" style={lineStyleCss} /></>;
  }

  return (
    <div
      id={id}
      className={className}
      style={{ display: "flex", justifyContent: justifyAlignment, paddingBlock: gap || "15px", ...style }}
    >
      <div
        role="separator"
        aria-orientation="horizontal"
        style={{
          display: "flex",
          alignItems: "center",
          width: dividerWidth,
          maxWidth: "100%",
        }}
      >
        {look === "line" ? (
          <span
            aria-hidden="true"
            style={{ ...lineStyleCss, flex: "none", width: "100%" }}
          />
        ) : (
          content
        )}
      </div>
    </div>
  );
}
