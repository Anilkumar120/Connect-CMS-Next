import fs from "node:fs";
import path from "node:path";
import { createRequire as makeRequire } from "node:module";

const root = path.resolve(process.argv[2] || process.cwd());
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const checks = [];
const add = (name, passed) => checks.push({ name, passed: Boolean(passed) });

try {
  const types = read("src/lib/builder/types.ts");
  const borderSource = read("src/lib/builder/border.ts");
  const admin = read("src/components/admin/UniversalBuilder.tsx");
  const publicRenderer = read("src/components/public/PublicBuilderDocument.tsx");

  add("Border model has responsive independent corner radius fields", [
    "topLeftRadius?: ResponsiveValue<string>",
    "topRightRadius?: ResponsiveValue<string>",
    "bottomRightRadius?: ResponsiveValue<string>",
    "bottomLeftRadius?: ResponsiveValue<string>",
  ].every((token) => types.includes(token)));
  add("Border model persists linked/unlinked radius state", types.includes("radiusLinked?: boolean"));
  add("Inspector contains a reusable linked/unlinked corner radius control", admin.includes("function BorderRadiusControls") && admin.includes("radiusLinked"));
  add("Inspector exposes all four separate corners", ["Top Left", "Top Right", "Bottom Right", "Bottom Left"].every((token) => admin.includes(`label=\"${token}\"`)) || ["Top Left", "Top Right", "Bottom Right", "Bottom Left"].every((token) => admin.includes(`\"${token}\"`)));
  add("Generic/Image/Image Box border panels use corner radius controls", (admin.match(/<BorderRadiusControls/g) || []).length === 3);
  add("Linked radius writes all four corners and the legacy shorthand", ["topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"].every((token) => admin.includes(token)) && admin.includes("radius: { ...asResponsive(border.radius), [device]: value }"));
  add("Corner values are stored for the active responsive device", admin.includes("[device]: value") && admin.includes("device: BuilderDevice"));
  add("Canvas and public renderer both use the shared border helper", admin.includes("builderBorderToCss(") && publicRenderer.includes("builderBorderToCss(s.border, device)"));
  add("Shared CSS maps all four border-radius corner properties", [
    "borderTopLeftRadius",
    "borderTopRightRadius",
    "borderBottomRightRadius",
    "borderBottomLeftRadius",
  ].every((token) => borderSource.includes(token)));
  add("Legacy shared border radius remains a fallback", borderSource.includes("if (radius !== undefined) result.borderRadius = radius") && borderSource.includes("resolveResponsiveString(border[key], device)"));

  // Execute the shared helper after erasing its type-only import. This verifies
  // actual output values rather than relying only on source-text assertions.
  const require = makeRequire(import.meta.url);
  const tsPath = require.resolve("typescript", { paths: [root] });
  const ts = require(tsPath);
  const js = ts.transpile(borderSource, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    strict: true,
  });
  const moduleShim = { exports: {} };
  new Function("module", "exports", js)(moduleShim, moduleShim.exports);
  const { builderBorderToCss, builderBorderToCssDeclarations } = moduleShim.exports;

  const old = builderBorderToCss({ style: "solid", width: "1px", radius: "8px" }, "desktop");
  add("Old saved document keeps its shared 8px radius", old.borderRadius === "8px");

  const perCorner = builderBorderToCss({
    style: "solid",
    radius: { desktop: "8px", tablet: "6px", mobile: "4px" },
    topLeftRadius: { desktop: "20px", tablet: "10px", mobile: "5px" },
    topRightRadius: { desktop: "0px", tablet: "2px", mobile: "3px" },
    bottomRightRadius: { desktop: "12px", tablet: "8px", mobile: "4px" },
    bottomLeftRadius: { desktop: "4px", tablet: "3px", mobile: "2px" },
  }, "desktop");
  add("Per-corner desktop radii map independently", perCorner.borderTopLeftRadius === "20px" && perCorner.borderTopRightRadius === "0px" && perCorner.borderBottomRightRadius === "12px" && perCorner.borderBottomLeftRadius === "4px");
  const mobile = builderBorderToCss({
    radius: "8px",
    topLeftRadius: { desktop: "20px", mobile: "5px" },
  }, "mobile");
  add("Mobile corner override falls back safely to its responsive value", mobile.borderTopLeftRadius === "5px");
  const declarations = builderBorderToCssDeclarations({ bottomRightRadius: "18px" }, "desktop");
  add("Public CSS declarations use valid kebab-case corner properties", declarations["border-bottom-right-radius"] === "18px");
  const tabletOnly = builderBorderToCss({ topRightRadius: { tablet: "11px" } }, "mobile");
  add("Tablet corner radius does not leak into Mobile", tabletOnly.borderTopRightRadius === undefined);

  let failed = 0;
  for (const check of checks) {
    console.log(`${check.passed ? "PASS" : "FAIL"}  ${check.name}`);
    if (!check.passed) failed += 1;
  }
  console.log(`\nBorder-radius audit: ${checks.length - failed}/${checks.length} checks passed.`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error(`Border-radius audit could not complete: ${error instanceof Error ? error.stack || error.message : String(error)}`);
  process.exitCode = 1;
}
