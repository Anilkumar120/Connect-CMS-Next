import type { BuilderBorder, BuilderDevice } from "./types";

type BorderSide = "top" | "right" | "bottom" | "left";
type BorderCss = Record<string, string | undefined>;

function resolveResponsiveString(
  value: string | { desktop?: string; tablet?: string; mobile?: string } | undefined,
  device: BuilderDevice,
): string | undefined {
  if (typeof value === "string") return value;
  if (!value) return undefined;
  // Match the Builder's responsive inheritance rule: Tablet and Mobile may
  // inherit Desktop, but never inherit each other.
  return value[device] ?? value.desktop;
}

/**
 * Shared border-to-CSS mapping for the Builder canvas and public renderer.
 * Side widths override the legacy shared width; old saved documents stay valid.
 */
export function builderBorderToCss(
  border: BuilderBorder | undefined,
  device: BuilderDevice,
): BorderCss {
  if (!border) return {};

  const result: BorderCss = {};
  const sides: BorderSide[] = ["top", "right", "bottom", "left"];

  for (const side of sides) {
    const capitalized = `${side[0].toUpperCase()}${side.slice(1)}`;
    const sideWidth = border[`${side}Width` as keyof BuilderBorder] as string | undefined;
    const width = sideWidth ?? border.width ?? (border.style && border.style !== "none" ? "1px" : "0px");
    const color = resolveResponsiveString(border.color, device);

    result[`border${capitalized}Style`] = border.style ?? "none";
    result[`border${capitalized}Width`] = width;
    if (color !== undefined) result[`border${capitalized}Color`] = color;
    else if (border.style && border.style !== "none") result[`border${capitalized}Color`] = "#dbe3ed";
  }

  // Keep the original shorthand for existing documents and use the explicit
  // corner properties as overrides when the new unlinked controls are used.
  const radius = resolveResponsiveString(border.radius, device);
  if (radius !== undefined) result.borderRadius = radius;

  const corners = [
    ["topLeftRadius", "borderTopLeftRadius"],
    ["topRightRadius", "borderTopRightRadius"],
    ["bottomRightRadius", "borderBottomRightRadius"],
    ["bottomLeftRadius", "borderBottomLeftRadius"],
  ] as const;
  for (const [key, cssProperty] of corners) {
    const cornerRadius = resolveResponsiveString(border[key], device);
    if (cornerRadius !== undefined) result[cssProperty] = cornerRadius;
  }
  return result;
}

export function builderBorderToCssDeclarations(
  border: BuilderBorder | undefined,
  device: BuilderDevice,
): Record<string, string> {
  const css = builderBorderToCss(border, device);
  return Object.fromEntries(
    Object.entries(css)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string")
      .map(([property, value]) => [
        property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
        value,
      ]),
  );
}
