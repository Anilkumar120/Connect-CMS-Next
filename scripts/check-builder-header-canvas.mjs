#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || process.cwd());
const adminPath = path.join(root, "src/components/admin/UniversalBuilder.tsx");
const cssPath = path.join(root, "src/components/admin/UniversalBuilder.module.css");
const admin = fs.readFileSync(adminPath, "utf8");
const css = fs.readFileSync(cssPath, "utf8");
const checks = [
  ["Header sample scroll preview markup removed", !admin.includes("SCROLL PREVIEW") && !admin.includes("headerPagePreview")],
  ["Header sample preview CSS removed", !css.includes("headerPagePreview") && !css.includes("BUILDER STICKY SCROLL PREVIEW")],
  ["Real Header template preview is retained", admin.includes('renderGlobalTemplatePreview("Header", currentGlobalTemplatePreviews?.header || null)')],
  ["Footer template preview is retained", admin.includes('renderGlobalTemplatePreview("Footer", currentGlobalTemplatePreviews?.footer || null)')],
  ["Canvas Add Section trigger exists for an empty canvas", admin.includes("canvasAddSectionButtonLarge") && admin.includes("Add a Section")],
  ["Add Section opens the existing layout structure picker", admin.includes("rootSection: true") && admin.includes("setLayoutPickerContext({")],
  ["Root sortable items remain unwrapped using Fragment", admin.includes("<Fragment key={node.id}>")],
  ["Root canvas has insertion controls between/after sections", admin.includes("styles.canvasInsertControl")],
  ["Insertion button requests the location immediately after its Section", admin.includes("addSection(index + 1)")],
  ["Layout picker context stores a root insertion index", admin.includes("insertIndex?: number") && admin.includes("layoutPickerContext.insertIndex")],
  ["New root Sections are inserted at the requested canvas index", admin.includes("nextRoot.splice(safeInsertIndex, 0, section)")],
  ["Duplicate topbar Add Section action removed", !admin.includes("<Plus size={15} /> Add Section")],
  ["Lead Generation widget import preserved", admin.includes('import LeadGenerationForm from "@/plugins/connect-lead-generation/components/LeadGenerationForm";')],
  ["Canvas viewport measurement hook remains after loading declaration", admin.includes("Canvas measurement runs after `loading` has been initialized.")],
  ["Canvas insertion button styles exist", css.includes(".canvasAddSectionButton") && css.includes(".canvasInsertControl")],
  ["Empty canvas prompt has responsive styling", css.includes(".emptyCanvasDropzone") && css.includes("@media (max-width: 650px)")],
];
let failures = 0;
for (const [name, pass] of checks) {
  console.log(`${pass ? "PASS" : "FAIL"} ${name}`);
  if (!pass) failures++;
}
console.log(`Header Canvas update audit: ${checks.length - failures}/${checks.length} passed`);
if (failures) process.exitCode = 1;
