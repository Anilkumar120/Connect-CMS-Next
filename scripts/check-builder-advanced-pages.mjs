import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] || ".");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const admin = read("src/components/admin/UniversalBuilder.tsx");
const css = read("src/components/admin/UniversalBuilder.module.css");
const api = read("src/app/api/admin/pages/route.ts");
const checks = [
  ["Advanced Layout group contains Position and Z-Index", /<ControlGroup title="Layout" defaultOpen>[\s\S]*label="Position"[\s\S]*label="Z-Index"[\s\S]*<\/ControlGroup>/.test(admin)],
  ["Separate Positioning accordion removed", !admin.includes('<ControlGroup title="Positioning">')],
  ["Unused Cache Settings accordion removed", !admin.includes('<ControlGroup title="Cache Settings">')],
  ["Motion Effects retained", admin.includes('<ControlGroup title="Motion Effects">')],
  ["Transform retained", admin.includes('<ControlGroup title="Transform">')],
  ["Responsive controls retained", admin.includes('<ControlGroup title="Responsive">')],
  ["Mask controls retained", admin.includes('<ControlGroup title="Mask">')],
  ["Attributes and Custom CSS retained", admin.includes('<ControlGroup title="Attributes">') && admin.includes('<ControlGroup title="Custom CSS">')],
  ["Page switcher is shown only for page documents", admin.includes('target.kind === "page" ? (') && admin.includes('aria-label="Switch page in Builder"')],
  ["Page switcher navigates to selected page builder", admin.includes('/admin/builder/pages/${encodeURIComponent(nextId)}')],
  ["Page list loads from authenticated admin pages API", admin.includes('fetch("/api/admin/pages"') && admin.includes('credentials: "same-origin"')],
  ["Current page fallback remains selectable", admin.includes('!builderPages.some((page) => page.id === target.id)')],
  ["Page switcher has responsive styling", css.includes(".pageSwitcherSelect") && css.includes("@media(max-width:980px)")],
  ["Admin pages API returns status for dropdown labels", /status:\s*true/.test(api)],
];
let failed = false;
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); if (!ok) failed = true; }
if (failed) process.exit(1);
console.log(`\nAdvanced + page switcher audit passed: ${checks.length}/${checks.length}`);
