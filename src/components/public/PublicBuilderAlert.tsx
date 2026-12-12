"use client";

import { createElement, useState, type CSSProperties } from "react";
import { getBuilderAlertColors } from "@/lib/builder/widgets";
import { themeIcons } from "./theme-icons";

type AlertStyle = CSSProperties & {
  "--builder-alert-dismiss-color"?: string;
  "--builder-alert-dismiss-hover-color"?: string;
  "--builder-alert-dismiss-transition"?: string;
};

type Props = {
  id?: string;
  className?: string;
  title: string;
  message: string;
  messageHtml?: string;
  alertType?: "info" | "success" | "warning" | "danger" | string;
  dismissible?: boolean;
  dismissIcon?: string;
  alertBackground?: string;
  alertBorderColor?: string;
  alertBorderWidth?: string;
  titleColor?: string;
  titleFontSize?: string;
  titleFontWeight?: string;
  titleTextShadow?: string;
  descriptionColor?: string;
  descriptionFontSize?: string;
  descriptionFontWeight?: string;
  descriptionTextShadow?: string;
  dismissIconSize?: string;
  dismissIconVerticalPosition?: string;
  dismissIconHorizontalPosition?: string;
  dismissIconNormalColor?: string;
  dismissIconHoverColor?: string;
  dismissIconTransitionDuration?: string;
  style?: AlertStyle;
};

export default function PublicBuilderAlert({
  id,
  className,
  title,
  message,
  messageHtml,
  alertType = "info",
  dismissible = false,
  dismissIcon = "X",
  alertBackground,
  alertBorderColor,
  alertBorderWidth,
  titleColor,
  titleFontSize,
  titleFontWeight,
  titleTextShadow,
  descriptionColor,
  descriptionFontSize,
  descriptionFontWeight,
  descriptionTextShadow,
  dismissIconSize,
  dismissIconVerticalPosition,
  dismissIconHorizontalPosition,
  dismissIconNormalColor,
  dismissIconHoverColor,
  dismissIconTransitionDuration,
  style,
}: Props) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const colors = getBuilderAlertColors(alertType);
  const DismissIcon = themeIcons[dismissIcon];
  const dismissButtonStyle: AlertStyle = {
    position: "absolute",
    top: dismissIconVerticalPosition || 6,
    right: dismissIconHorizontalPosition || 7,
    display: "grid",
    width: 28,
    height: 28,
    placeItems: "center",
    border: 0,
    borderRadius: 4,
    background: "transparent",
    fontSize: dismissIconSize || 16,
    lineHeight: 1,
    cursor: "pointer",
    "--builder-alert-dismiss-color": dismissIconNormalColor || "inherit",
    "--builder-alert-dismiss-hover-color": dismissIconHoverColor || dismissIconNormalColor || "inherit",
    "--builder-alert-dismiss-transition": dismissIconTransitionDuration || "0.2s",
  };
  return (
    <div
      id={id}
      className={className}
      role="alert"
      style={{
        position: "relative",
        padding: style?.padding || 13,
        paddingRight: dismissible ? 42 : style?.paddingRight,
        border: style?.border || `1px solid ${alertBorderColor || colors.border}`,
        borderLeftWidth: alertBorderWidth || style?.borderLeftWidth || 4,
        borderRadius: style?.borderRadius || 5,
        background: style?.background || alertBackground || colors.background,
        color: style?.color || colors.color,
        ...style,
      }}
    >
      <strong style={{ color: titleColor || undefined, fontSize: titleFontSize || undefined, fontWeight: titleFontWeight || undefined, textShadow: titleTextShadow || undefined }}>
        {title}
      </strong>
      <div style={{ margin: "5px 0 0", color: descriptionColor || undefined, fontSize: descriptionFontSize || undefined, fontWeight: descriptionFontWeight || undefined, textShadow: descriptionTextShadow || undefined }} dangerouslySetInnerHTML={messageHtml !== undefined ? { __html: messageHtml } : undefined}>{messageHtml === undefined ? message : null}</div>
      {dismissible ? (
        <button
          type="button"
          aria-label="Dismiss alert"
          onClick={() => setVisible(false)}
          style={dismissButtonStyle}
          className="public-builder-alert-dismiss"
        >
          {DismissIcon
            ? createElement(DismissIcon, { size: dismissIconSize || 16 })
            : "×"}
        </button>
      ) : null}
    </div>
  );
}
