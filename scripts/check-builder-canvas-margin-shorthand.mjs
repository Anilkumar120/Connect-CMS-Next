#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] || process.cwd());
const file = path.join(root, "src/components/admin/UniversalBuilder.tsx");
if (!fs.existsSync(file)) { console.error(`FAIL Missing source: ${file}`); process.exit(1); }
const source = fs.readFileSync(file, "utf8");
const getNodeStart = source.indexOf("function getNodeInlineStyle(");
const getCanvasStart = source.indexOf("function getCanvasFlexItemStyle(");
const getCanvasEnd = source.indexOf("function ", getCanvasStart + 24);
const getNode = getNodeStart >= 0 ? source.slice(getNodeStart, source.indexOf("function ", getNodeStart + 24)) : "";
const getCanvas = getCanvasStart >= 0 ? source.slice(getCanvasStart, getCanvasEnd > getCanvasStart ? getCanvasEnd : undefined) : "";
const checks = [
 ["CSS margin shorthand expander exists", source.includes("function expandCanvasMarginShorthand(value: unknown)")],
 ["CSS function values are kept as a single token", source.includes("depth === 0") && source.includes("if (character === \"(\") depth += 1;")],
 ["getNodeInlineStyle does not emit margin shorthand", !/put\("margin",/.test(getNode)],
 ["getNodeInlineStyle emits marginTop", /put\("marginTop"/.test(getNode)],
 ["getNodeInlineStyle emits marginRight", /put\("marginRight"/.test(getNode)],
 ["getNodeInlineStyle emits marginBottom", /put\("marginBottom"/.test(getNode)],
 ["getNodeInlineStyle emits marginLeft", /put\("marginLeft"/.test(getNode)],
 ["horizontal alignment overrides longhand margins", /style\.marginLeft\s*=/.test(getNode) && /style\.marginRight\s*=/.test(getNode)],
 ["Sortable Canvas style does not emit margin shorthand", !/\bmargin:\s*isLayoutNode/.test(getCanvas)],
 ["Sortable Canvas style emits marginTop and marginBottom", /marginTop:\s*style\.marginTop/.test(getCanvas) && /marginBottom:\s*style\.marginBottom/.test(getCanvas)],
 ["Sortable Canvas style emits marginLeft and marginRight", /marginLeft:\s*centerFixedLayout/.test(getCanvas) && /marginRight:\s*centerFixedLayout/.test(getCanvas)],
 ["Fixed-width root centering is preserved", /centerFixedLayout/.test(getCanvas) && /"auto"/.test(getCanvas)],
 ["1/2/3/4 value CSS margin expansion is implemented", source.includes("if (values.length === 1)") && source.includes("if (values.length === 2)") && source.includes("if (values.length === 3)") && source.includes("left: values[3]")],
];
for (const [name, ok] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
const failed=checks.filter(([,ok])=>!ok).length;
console.log(`Canvas Margin Shorthand audit: ${checks.length-failed}/${checks.length}`);
if (failed) process.exit(1);
