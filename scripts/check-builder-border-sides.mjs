import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || process.cwd());
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const checks = [];
const add = (name, passed) => checks.push({ name, passed: Boolean(passed) });

try {
  const types = read("src/lib/builder/types.ts");
  const border = read("src/lib/builder/border.ts");
  const admin = read("src/components/admin/UniversalBuilder.tsx");
  const publicRenderer = read("src/components/public/PublicBuilderDocument.tsx");

  add("Border schema stores independent Top/Right/Bottom/Left widths", ["topWidth?: string", "rightWidth?: string", "bottomWidth?: string", "leftWidth?: string"].every((token) => types.includes(token)));
  add("Border schema keeps legacy shared width/style/color compatibility", ["width?: string", "style?: BuilderBorderStyle", "color?: string | ResponsiveValue<string>"].every((token) => types.includes(token)));
  add("Linked/unlinked side mode is persisted", types.includes("linked?: boolean"));
  add("Inspector includes linked/unlinked border width control", admin.includes("function BorderWidthControls") && admin.includes("Linked") && admin.includes("Unlinked"));
  add("Inspector exposes all four sides", ["label=\"Top\"", "label=\"Right\"", "label=\"Bottom\"", "label=\"Left\""].every((token) => admin.includes(token)));
  add("Generic widget border uses side controls", (admin.match(/<BorderWidthControls/g) || []).length >= 3);
  add("Image and Image Box use side-specific border controls", admin.includes("onChange={updateImageBoxImageBorderPatch}") && admin.includes("updateBorderPatch(patch"));
  add("Unlinked mode writes only the selected side", admin.includes('[`${side}Width`]: value, linked: false'));
  add("Linked mode writes all sides together", ["topWidth: value", "rightWidth: value", "bottomWidth: value", "leftWidth: value"].every((token) => admin.includes(token)));
  add("Responsive device values are saved through builder style device updater", admin.includes("setBuilderStyleForDevice(") && admin.includes("updateBorderPatch"));
  add("Canvas uses shared border-to-CSS helper", admin.includes('from "@/lib/builder/border"') && (admin.match(/builderBorderToCss\(/g) || []).length >= 3);
  add("Public renderer uses the same shared border helper", publicRenderer.includes('from "@/lib/builder/border"') && publicRenderer.includes("builderBorderToCss(s.border, device)"));
  add("Public Image Box image border supports all four sides", publicRenderer.includes("builderBorderToCssDeclarations(border, device)"));
  add("Public hover border supports all four sides", publicRenderer.includes("builderBorderToCss(interactionBorder, device)"));
  add("Public Button reads four side-specific CSS variables", ["borderTopWidth: \"var(--builder-style-border-top-width", "borderRightWidth: \"var(--builder-style-border-right-width", "borderBottomWidth: \"var(--builder-style-border-bottom-width", "borderLeftWidth: \"var(--builder-style-border-left-width"].every((token) => publicRenderer.includes(token)));
  add("Shared helper falls back to legacy width for old saved documents", border.includes("sideWidth ?? border.width"));
  add("Shared helper maps four independent side widths", ["border${capitalized}Width", "border${capitalized}Style", "border${capitalized}Color"].every((token) => border.includes(token)));

  let failed = 0;
  for (const check of checks) {
    const label = check.passed ? "PASS" : "FAIL";
    console.log(`${label}  ${check.name}`);
    if (!check.passed) failed += 1;
  }
  console.log(`\nBorder-side audit: ${checks.length - failed}/${checks.length} checks passed.`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error(`Border-side audit could not complete: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
