"use client";

import { useState, type CSSProperties } from "react";

type Props = {
  id?: string;
  className?: string;
  title: string;
  message: string;
  alertType?: "info" | "success" | "warning" | "danger" | string;
  dismissible?: boolean;
  style?: CSSProperties;
};

const COLORS: Record<string, { color: string; background: string; border: string }> = {
  success: { color: "#166534", background: "#f0fdf4", border: "#86efac" },
  warning: { color: "#92400e", background: "#fffbeb", border: "#fcd34d" },
  danger: { color: "#991b1b", background: "#fef2f2", border: "#fca5a5" },
  info: { color: "#1e40af", background: "#eff6ff", border: "#93c5fd" },
};

export default function PublicBuilderAlert({
  id,
  className,
  title,
  message,
  alertType = "info",
  dismissible = false,
  style,
}: Props) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const colors = COLORS[alertType] || COLORS.info;
  return (
    <div
      id={id}
      className={className}
      role="status"
      style={{
        position: "relative",
        padding: style?.padding || 13,
        paddingRight: dismissible ? 42 : style?.paddingRight,
        border: style?.border || `1px solid ${colors.border}`,
        borderLeftWidth: style?.borderLeftWidth ?? 4,
        borderRadius: style?.borderRadius || 5,
        background: style?.background || colors.background,
        color: style?.color || colors.color,
        ...style,
      }}
    >
      <strong>{title}</strong>
      <p style={{ margin: "5px 0 0" }}>{message}</p>
      {dismissible ? (
        <button
          type="button"
          aria-label="Dismiss alert"
          onClick={() => setVisible(false)}
          style={{
            position: "absolute",
            top: 6,
            right: 7,
            display: "grid",
            width: 28,
            height: 28,
            placeItems: "center",
            border: 0,
            borderRadius: 4,
            background: "transparent",
            color: "inherit",
            fontSize: 20,
            lineHeight: 1,
            cursor: "pointer",
          }}
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
