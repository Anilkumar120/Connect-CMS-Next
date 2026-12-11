import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || process.cwd());
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const checks = [];
const add = (name, passed) => checks.push({ name, passed: Boolean(passed) });

try {
  const admin = read("src/components/admin/UniversalBuilder.tsx");
  const publicRenderer = read("src/components/public/PublicBuilderDocument.tsx");
  const layoutStart = admin.indexOf("  const renderLayoutPanel = () => {");
  const styleStart = admin.indexOf("  const renderStylePanel = () => {");
  const advancedStart = admin.indexOf("  const renderAdvancedPanel = () => {");

  if (layoutStart < 0 || styleStart <= layoutStart || advancedStart <= styleStart) {
    throw new Error("Could not locate Layout / Style / Advanced inspector panel boundaries.");
  }

  const layoutPanel = admin.slice(layoutStart, styleStart);
  const stylePanel = admin.slice(styleStart, advancedStart);

  add(
    "Section / Container / Column Layout tab has no background color control",
    !layoutPanel.includes("Background Color") &&
      !layoutPanel.includes('<ColorControl') &&
      !layoutPanel.includes('ControlGroup title="Background"'),
  );
  add(
    "Layout tab retains structure controls (Display, Direction, alignment, sizing and spacing)",
    ["Display", "Direction", "Justify Content", "Align Items", "Width", "Height", "Gap"].every((token) => layoutPanel.includes(token)),
  );
  add(
    "Style tab owns the Background group for all layout nodes",
    stylePanel.includes('<ControlGroup title="Background" defaultOpen={LAYOUT_TYPES.has(node.type)}>'),
  );
  add(
    "Background Color is editable in Style tab",
    stylePanel.includes('label="Background Color"') && stylePanel.includes('updateCurrentBackground("color", value)'),
  );
  add(
    "Background Type, Gradient and media controls remain in Style tab",
    stylePanel.includes('label="Background Type"') &&
      stylePanel.includes('value: "gradient"') &&
      stylePanel.includes('updateCurrentBackground("gradient"'),
  );
  add(
    "Hover background state remains in Style tab",
    stylePanel.includes('renderStyleStateControl("background")') && stylePanel.includes("isHoverStyle"),
  );
  add(
    "Public renderer still applies the saved node background",
    publicRenderer.includes("Object.assign(style, backgroundStyle(s.background, device))") &&
      publicRenderer.includes("function backgroundStyle("),
  );
  add(
    "Inspector Layout tab is used only for layout nodes",
    admin.includes('const inspectorTabs = isLayoutNode') &&
      /\{\s*isLayoutNode\s*&&\s*activeInspectorTab\s*===\s*"layout"\s*&&\s*renderLayoutPanel\(\)\s*\}/.test(admin),
  );

  let failed = 0;
  for (const check of checks) {
    console.log(`${check.passed ? "PASS" : "FAIL"}  ${check.name}`);
    if (!check.passed) failed += 1;
  }
  console.log(`\nLayout/Style separation audit: ${checks.length - failed}/${checks.length} checks passed.`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error(`Layout/Style audit could not complete: ${error instanceof Error ? error.stack || error.message : String(error)}`);
  process.exitCode = 1;
}
