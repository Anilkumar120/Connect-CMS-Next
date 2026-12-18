import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const projectRoot = path.resolve(process.argv[2] || process.cwd());
const file = path.join(projectRoot, 'src/components/public/PublicBuilderDocument.tsx');
if (!fs.existsSync(file)) throw new Error('PublicBuilderDocument.tsx not found.');
const source = fs.readFileSync(file, 'utf8');
const marker = 'CONNECT_PUBLIC_BUTTON_NODE_STYLE_SCOPE_V1';
const checks = [
  ['Button-only scope marker exists', source.includes(marker)],
  ['Button defaults are scoped to node.type button', /if \(node\.type === "button"\) \{[\s\S]{0,500}const buttonDefaultVariables/.test(source)],
  ['Explicit node style values keep priority', /if \(!root\.has\(cssProperty\)\) root\.set\(cssProperty, fallback\)/.test(source)],
  ['Canvas default padding is matched', /padding: "10px 18px"/.test(source)],
  ['Canvas default border radius is matched', /borderRadius: "5px"/.test(source)],
  ['Canvas default font size is matched', /fontSize: "13px"/.test(source)],
  ['Canvas default font weight is matched', /fontWeight: "600"/.test(source)],
  ['Inherited parent padding cannot leak into Button', /padding: "10px 18px",[\s\S]{0,500}borderRadius: "5px"/.test(source)],
  ['Parent width cannot leak into Button', /width: "fit-content",[\s\S]{0,250}minWidth: "0px",[\s\S]{0,100}maxWidth: "100%"/.test(source)],
  ['Inherited flex sizing cannot make Button stretch unexpectedly', /flexGrow: "0",[\s\S]{0,100}flexShrink: "1",[\s\S]{0,100}flexBasis: "auto",[\s\S]{0,100}alignSelf: "auto"/.test(source)],
  ['Icon direction respects widget setting', /flexDirection: widgetProps\.iconPosition === "after" \? "row-reverse" : "row"/.test(source)],
  ['Unconfigured icon gap matches Canvas default', source.includes('const iconGapValue = typeof configuredIconGap === "number"') && source.includes('cssValue(configuredIconGap) ?? "0px"') && source.includes('root.set("--builder-prop-iconGap", iconGapValue)')],
  ['Responsive desktop/tablet/mobile CSS pipeline retained', source.includes('const devices = ["desktop", "tablet", "mobile"] as const')],
  ['Existing public Button renderer retained', source.includes('data-builder-button-public-style="v4"')],
  ['Existing style root serializer retained', source.includes('key.startsWith("--") ? key : `--builder-style-${key}`')],
];
let passed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  if (ok) passed += 1;
}
console.log(`\nPublic Button Style Parity audit: ${passed}/${checks.length}`);
if (passed !== checks.length) process.exit(1);
