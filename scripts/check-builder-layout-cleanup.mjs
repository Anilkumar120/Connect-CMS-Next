import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '.');
const adminPath = path.join(root, 'src/components/admin/UniversalBuilder.tsx');
const publicPath = path.join(root, 'src/components/public/PublicBuilderDocument.tsx');

function fail(message) {
  console.error(`FAIL  ${message}`);
  process.exitCode = 1;
}
function load(file) {
  if (!fs.existsSync(file)) {
    fail(`Missing required file: ${file}`);
    return '';
  }
  return fs.readFileSync(file, 'utf8');
}

const admin = load(adminPath);
const publicDoc = load(publicPath);
const start = admin.indexOf('  const renderLayoutPanel = () => {');
const end = admin.indexOf('  const getStyleGroupState = (group: string) =>', start);
const layout = start >= 0 && end > start ? admin.slice(start, end) : '';
const styleStart = admin.indexOf('  const renderStylePanel = () => {');
const styleEnd = admin.indexOf('  const renderAdvancedPanel = () => {', styleStart);
const style = styleStart >= 0 && styleEnd > styleStart ? admin.slice(styleStart, styleEnd) : '';

const checks = [
  ['layout inspector exists', Boolean(layout)],
  ['one Container Layout accordion', (layout.match(/<ControlGroup title="Container Layout"/g) || []).length === 1],
  ['separate Size accordion removed', !layout.includes('<ControlGroup title="Size">')],
  ['separate Content Width accordion removed', !layout.includes('<ControlGroup title="Content Width">')],
  ['separate Items Gap accordion removed', !layout.includes('<ControlGroup title="Items Gap">')],
  ['Items Gap is inside Container Layout and has icon', layout.includes('<LayoutGrid size={14}') && layout.includes('<span>Items Gap</span>')],
  ['row and column gap controls present', layout.includes('label="Row"') && layout.includes('label="Column"') && layout.includes('updateResponsiveStyle("rowGap"') && layout.includes('updateResponsiveStyle("columnGap"')],
  ['Flex Child hidden on Section / Inner Section / Container / Column', layout.includes('! ["section", "inner-section", "container", "column"].includes(node.type)')],
  ['Content Width selector limited to Section and Container', layout.includes('(node.type === "section" || node.type === "container") ? (') && layout.includes('label="Content Width"')],
  ['Width and Height remain in same layout group', layout.includes('label={widthLabel}') && layout.includes('label="Height"')],
  ['Overflow stays in Additional Options', layout.includes('label="Overflow"')],
  ['HTML Tag stays in Additional Options', layout.includes('label="HTML Tag"')],
  ['No background color field in Layout', !layout.includes('label="Background Color"') && !layout.includes('title="Background"')],
  ['Typography group is hidden for layout nodes', style.includes('!LAYOUT_TYPES.has(node.type) ? (') && style.includes('Typography')],
  ['Text Color group is hidden for layout nodes', admin.includes('!LAYOUT_TYPES.has(node.type) && !["menu", "tabs", "post-tabs"].includes(node.type)')],
  ['Background remains in Style', style.includes('<ControlGroup title="Background"')],
  ['Background Overlay is a separate Style group', style.includes('<ControlGroup title="Background Overlay"')],
  ['Border is a separate Style group for layout nodes', style.includes('title={LAYOUT_TYPES.has(node.type) ? "Border" : "Border & Shadow"}')],
  ['Canvas Section and Container content width helper', admin.includes('(node.type === "section" || node.type === "container") && responsiveProps.contentWidth !== "full"')],
  ['Public renderer Section and Container content width helper', publicDoc.includes('if (node.type === "section" || node.type === "container") {')],
  ['Canvas background overlay opacity', admin.includes('const overlayOpacity = Math.max(0, Math.min(1, Number(background.overlayOpacity) || 0));')],
  ['Public background overlay and blend mode', publicDoc.includes('const overlayOpacity = Math.max(0, Math.min(1, Number(background.overlayOpacity) || 0));') && publicDoc.includes('backgroundBlendMode')],
  ['Layout cleanup marker present in both render paths', admin.includes('CONNECT_BUILDER_ELEMENTOR_LAYOUT_CLEANUP_V1') && publicDoc.includes('CONNECT_BUILDER_ELEMENTOR_LAYOUT_CLEANUP_V1')],
];

let passed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (ok) passed++;
}
console.log(`\nBuilder layout cleanup audit: ${passed}/${checks.length} passed.`);
if (passed !== checks.length) process.exitCode = 1;
