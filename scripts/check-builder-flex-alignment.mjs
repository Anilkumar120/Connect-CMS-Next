import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import ts from "typescript";

const root = path.resolve(process.argv[2] || process.cwd());
const adminPath = path.join(root, "src/components/admin/UniversalBuilder.tsx");
const publicPath = path.join(root, "src/components/public/PublicBuilderDocument.tsx");
const admin = fs.readFileSync(adminPath, "utf8");
const pub = fs.readFileSync(publicPath, "utf8");
const checks = [];
const check = (name, condition) => { checks.push({name, pass: Boolean(condition)}); };

check("Admin flex alignment marker", admin.includes("CONNECT_BUILDER_FLEX_ALIGNMENT_FILL_V1"));
check("Public flex alignment marker", pub.includes("CONNECT_PUBLIC_FLEX_ALIGNMENT_FILL_V1"));
check("Canvas adds height only to vertical Flex children wrapper", admin.includes('childrenStyle.display === "flex"') && admin.includes('childrenStyle.height = "100%"') && admin.includes('childrenStyle.flex = "1 1 auto"'));
check("Canvas DropArea height is conditional on vertical Flex", admin.includes('style={isVerticalFlexLayout') && admin.includes('minHeight: "100%"'));
check("Canvas layout preview height is conditional on vertical Flex", admin.includes('previewLayoutDisplay === "flex" && previewFlexDirection.startsWith("column")') && admin.includes('style.height = style.height || "100%"'));
check("Canvas reads parent align-items", admin.includes('const parentAlignItems = String(parentStyle.alignItems || "stretch");'));
check("Canvas Grid stretch branch remains separate", admin.includes('if (parentDisplay === "grid" && !hasExplicitSize)'));
check("Canvas retains full-width only for stretch", /if \(parentAlignItems === "stretch"\) \{[\s\S]{0,180}result\.width = "100%"/.test(admin));
check("Canvas clears default width for center/start/end", /result\.width = undefined;[\s\S]{0,180}result\.alignSelf = style\.alignSelf/.test(admin));
check("Public wrapper uses conditional height CSS variables", pub.includes('height: "var(--builder-layout-height, auto)"') && pub.includes('minHeight: "var(--builder-layout-min-height, auto)"'));
check("Public sets height variables only for vertical Flex", pub.includes('if (display === "flex" && direction.startsWith("column"))') && pub.includes('add(layout, "height", "100%")'));
check("Grid layout behavior remains separately handled", pub.includes('} else if (display === "grid") {'));
check("Public reads parent align-items", pub.includes('const parentAlignItems = String(responsive(style.alignItems, device) || "stretch");'));
check("Public keeps stretch behavior", pub.includes('if (parentAlignItems === "stretch")') && pub.includes('align-self:stretch'));
check("Public allows intrinsic width outside stretch", pub.includes('width:auto!important') && pub.includes('--builder-style-width:auto'));
check("Responsive desktop/tablet/mobile CSS logic retained", pub.includes('device === "tablet"') && pub.includes('device === "mobile"'));
check("Form and Lead Generation paths retained", admin.includes("LeadGenerationForm") && admin.includes("BuilderFormControls"));

for (const [name, source] of [["UniversalBuilder.tsx", admin], ["PublicBuilderDocument.tsx", pub]]) {
  const result = ts.transpileModule(source, {
    compilerOptions: {jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext},
    fileName: name,
    reportDiagnostics: true,
  });
  const syntaxErrors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  check(`${name} TypeScript/TSX syntax`, syntaxErrors.length === 0);
  if (syntaxErrors.length) {
    for (const d of syntaxErrors) {
      const msg = ts.flattenDiagnosticMessageText(d.messageText, "\n");
      console.error(name, msg);
    }
  }
}

for (const item of checks) console.log(`${item.pass ? "PASS" : "FAIL"} ${item.name}`);
const passed = checks.filter(x=>x.pass).length;
console.log(`\n${passed}/${checks.length} checks passed.`);
if (passed !== checks.length) process.exit(1);
