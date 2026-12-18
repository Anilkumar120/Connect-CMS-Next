"use client";

import { useState } from "react";
import { themeIcons } from "./theme-icons";

type Props = {
  href: string;
  label: string;
  target: "_self" | "_blank";
  iconName: string;
  iconImage: string;
  size: string;
  buttonSize: string;
  radius: string;
  iconColor: string;
  hoverIconColor: string;
  backgroundColor: string;
  hoverBackgroundColor: string;
};

/** Client-only social link: hover handlers must not cross the Server Component boundary. */
export default function PublicSocialIconLink({
  href,
  label,
  target,
  iconName,
  iconImage,
  size,
  buttonSize,
  radius,
  iconColor,
  hoverIconColor,
  backgroundColor,
  hoverBackgroundColor,
}: Props) {
  const [hovered, setHovered] = useState(false);
  const Icon = iconName ? themeIcons[iconName] : null;
  const color = hovered ? hoverIconColor : iconColor;
  const background = hovered ? hoverBackgroundColor : backgroundColor;

  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      target={target}
      rel={target === "_blank" ? "noopener noreferrer" : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flex: "0 0 auto",
        width: buttonSize,
        height: buttonSize,
        borderRadius: radius,
        color,
        background,
        textDecoration: "none",
        transition: "color .18s ease, background-color .18s ease",
      }}
    >
      {iconImage ? (
        <img src={iconImage} alt="" style={{ width: size, height: size, objectFit: "contain" }} />
      ) : Icon ? (
        <Icon size={22} color="currentColor" style={{ width: size, height: size, color: "currentColor" }} />
      ) : null}
    </a>
  );
}
