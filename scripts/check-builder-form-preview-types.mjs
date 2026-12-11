import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || process.cwd());
const builderPath = path.join(root, "src/components/admin/UniversalBuilder.tsx");
const controlsPath = path.join(root, "src/components/admin/BuilderFormControls.tsx");

function read(file) {
  if (!fs.existsSync(file)) {
    console.error(`FAIL  Missing ${path.relative(root, file)}`);
    process.exitCode = 1;
    return "";
  }
  return fs.readFileSync(file, "utf8");
}

const builder = read(builderPath);
const controls = read(controlsPath);
const checks = [
  ["UniversalBuilder imports the shared FormField type", /import type \{ FormField \} from "@\/lib\/forms";/.test(builder)],
  ["BuilderFormPreviewDraft uses FormField[]", /type BuilderFormPreviewDraft\s*=\s*\{[\s\S]*?fields:\s*FormField\[\];/.test(builder)],
  ["BuilderFormControls preview callback uses FormField[]", /onPreviewChange:\s*\(formId:\s*string,\s*draft:\s*\{[\s\S]*?fields:\s*FormField\[\];/.test(controls)],
  ["FormField stays the shared type used by the PublicShortcodeWidget", fs.existsSync(path.join(root, "src/components/public/PublicShortcodeWidget.tsx")) && /import type \{ FormField \} from "@\/lib\/forms";/.test(fs.readFileSync(path.join(root, "src/components/public/PublicShortcodeWidget.tsx"), "utf8"))],
];
for (const [label, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}`);
  if (!passed) process.exitCode = 1;
}
if (!process.exitCode) console.log(`\nForm preview type audit passed: ${checks.length} checks.`);
