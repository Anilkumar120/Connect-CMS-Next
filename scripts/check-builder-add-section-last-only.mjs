#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || process.cwd());
const adminPath = path.join(root, "src/components/admin/UniversalBuilder.tsx");
const admin = fs.readFileSync(adminPath, "utf8");
const checks = [];
const addControlCount = (admin.match(/className=\{styles\.canvasInsertControl\}/g) || []).length;
const oldPerItemControl = /layout\.root\.map\(\(node,\s*index\)\s*=>[\s\S]{0,7000}?addSection\(index\s*\+\s*1\)/.test(admin);
const mapEnd = admin.indexOf("</SortableContext>", admin.indexOf('items={layout.root.map((node) => node.id)}'));
const finalControl = admin.indexOf('className={styles.canvasInsertControl}', mapEnd);
const dropAreaEnd = admin.indexOf("</DropArea>", mapEnd);
const finalControlInDropArea = mapEnd >= 0 && finalControl > mapEnd && dropAreaEnd > finalControl;
const rootIndexCall = /addSection\(layout\.root\.length\)/.test(admin);
const emptyCanvasControl = admin.includes("canvasAddSectionButtonLarge") && admin.includes("addSection();");

checks.push(["The root sortable map renders only the root nodes", admin.includes("layout.root.map((node) => (") && admin.includes("<SortableCanvasNode")]);
checks.push(["Each root item has its own stable React key", admin.includes("key={node.id}")]);
checks.push(["No Add Section control is rendered under each root item", !oldPerItemControl]);
checks.push(["Exactly one Add Section insertion control exists for a non-empty root canvas", addControlCount === 1]);
checks.push(["The single insertion control is rendered after the SortableContext", finalControlInDropArea]);
checks.push(["The final control inserts after the last root element", rootIndexCall]);
checks.push(["The empty canvas still has its centered Add Section button", emptyCanvasControl]);
checks.push(["The structure picker still supports root Section insertion", admin.includes("rootSection: true") && admin.includes("nextRoot.splice(safeInsertIndex, 0, section)")]);
checks.push(["Nested Container structure insertion remains available", admin.includes("onAddLayout={openNestedLayoutPicker}")]);
checks.push(["Lead Generation Form widget remains in the Builder", admin.includes('import LeadGenerationForm from "@/plugins/connect-lead-generation/components/LeadGenerationForm"')]);
checks.push(["Header and Footer template previews remain", admin.includes('renderGlobalTemplatePreview("Header", currentGlobalTemplatePreviews?.header || null)') && admin.includes('renderGlobalTemplatePreview("Footer", currentGlobalTemplatePreviews?.footer || null)')]);
checks.push(["Header sample scroll preview remains removed", !admin.includes("SCROLL PREVIEW") && !admin.includes("headerPagePreview")]);

let failures = 0;
for (const [name, pass] of checks) {
  console.log(`${pass ? "PASS" : "FAIL"} ${name}`);
  if (!pass) failures++;
}
console.log(`Add Section last-only audit: ${checks.length - failures}/${checks.length} passed`);
if (failures) process.exitCode = 1;
