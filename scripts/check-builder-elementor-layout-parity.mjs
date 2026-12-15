import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const admin = read('src/components/admin/UniversalBuilder.tsx');
const adminCss = read('src/components/admin/UniversalBuilder.module.css');
const publicRenderer = read('src/components/public/PublicBuilderDocument.tsx');
const types = read('src/lib/builder/types.ts');
const leadOptionsRoute = read('src/app/api/public/lead-generation/options/route.ts');
const checks = [];

function check(name, condition) {
  assert.ok(condition, name);
  checks.push(name);
}

// Container Layout / outer width / content width / position.
check('Container Layout is a real controlled Flexbox/Grid selector', /label="Container Layout"[\s\S]{0,420}value=\{String\(selectedDisplay\)\}[\s\S]{0,500}value: "flex"[\s\S]{0,100}value: "grid"[\s\S]{0,160}updateResponsiveStyle\("display", value\)/.test(admin));
check('Legacy Block layout remains selectable', /label: "Block \(Legacy\)", value: "block"/.test(admin));
check('Content Width is independent from outer Width', /label="Content Width"[\s\S]{0,360}updateResponsiveProp\("contentWidth", value\)/.test(admin));
check('Outer Width writes responsive styles.width', /const updateLayoutWidth = \(value: string\) => updateResponsiveStyle\("width", value\)/.test(admin));
check('Inner Content Max Width writes props.containerWidth', /label="Inner Content Max Width"[\s\S]{0,300}updateInnerContentWidth/.test(admin) && /setBuilderPropForDevice\(currentNode\.props, "containerWidth", value, device\)/.test(admin));
check('Section and Container provide explicit Left / Center / Right position controls', /label="Horizontal Position"[\s\S]{0,600}value: "left"[\s\S]{0,180}value: "center"[\s\S]{0,180}value: "right"[\s\S]{0,260}updateResponsiveStyle\("horizontalAlign", value\)/.test(admin));
check('Horizontal alignment is a responsive BuilderStyle property', /horizontalAlign\?: ResponsiveValue<BuilderHorizontalAlign>/.test(types));
check('Admin Canvas maps horizontal alignment to margins', /if \(horizontalAlign === "left"\)[\s\S]{0,500}marginLeft = "auto"[\s\S]{0,260}marginRight = "0px"/.test(admin));
check('Public renderer maps the same horizontal alignment to margins', /const horizontalAlign = responsive\(s\.horizontalAlign, device\)[\s\S]{0,500}put\("marginLeft", "auto"\)[\s\S]{0,280}put\("marginRight", "0px"\)/.test(publicRenderer));
check('Existing boxed Section width remains available for legacy documents', /Legacy Section\/Container documents stored their boxed width in props\.containerWidth/.test(admin) && /Preserve older boxed Section\/Container widths until a dedicated outer Width is saved/.test(publicRenderer));

// Flex Container controls and real Flex Item behavior.
check('Flex direction includes Row / Column and reverse modes', /value: "row-reverse"[\s\S]{0,120}value: "column-reverse"/.test(admin));
check('Flex container exposes Justify Content and Align Items', /label="Justify Content"[\s\S]{0,1800}label="Align Items"/.test(admin));
check('Flex container exposes Wrap and conditional Align Content', /label="Wrap"[\s\S]{0,1000}label="Align Content"/.test(admin));
check('Flex container has independent Row and Column gaps', /label="Row"[\s\S]{0,250}updateResponsiveStyle\("rowGap", value\)[\s\S]{0,260}label="Column"[\s\S]{0,260}updateResponsiveStyle\("columnGap", value\)/.test(admin));
check('Flex Child settings render only for items inside a Flex parent', /Boolean\(selectedParent\) && selectedParentDisplay === "flex" \?/.test(admin) && admin.includes('ControlGroup title="Flex Child"'));
check('Flex Basis supports Default and Custom', /label="Flex Basis"[\s\S]{0,400}label: "Default", value: "default"[\s\S]{0,120}label: "Custom", value: "custom"/.test(admin));
check('Default Flex Basis uses auto while Custom Width keeps an editable measure', /label="Flex Basis"[\s\S]{0,900}: "auto"\)[\s\S]{0,350}label="Custom Width"/.test(admin));
check('Flex Item Align Self has Auto / Start / Center / End / Stretch', /label="Align Self"[\s\S]{0,650}value: "auto"[\s\S]{0,120}value: "flex-start"[\s\S]{0,120}value: "center"[\s\S]{0,120}value: "flex-end"[\s\S]{0,120}value: "stretch"/.test(admin));
check('Flex Item Order supports Default / Start / End / Custom', /label="Order"[\s\S]{0,520}label: "Default", value: "default"[\s\S]{0,130}label: "Start", value: "start"[\s\S]{0,130}label: "End", value: "end"[\s\S]{0,140}label: "Custom", value: "custom"/.test(admin));
check('Flex Item Size supports Default / None / Grow / Shrink / Custom', /label="Size"[\s\S]{0,600}label: "Default", value: "default"[\s\S]{0,130}label: "None", value: "none"[\s\S]{0,130}label: "Grow", value: "grow"[\s\S]{0,130}label: "Shrink", value: "shrink"[\s\S]{0,130}label: "Custom", value: "custom"/.test(admin));
check('Canvas Flex Item honors configured Grow and Shrink even with explicit width', /const flexGrow = Number\(style\.flexGrow \?\? 0\)[\s\S]{0,260}result\.flexGrow = Number\.isFinite\(flexGrow\)/.test(admin));
check('Public Flex Item honors configured Grow and Shrink even with explicit width', /const flexGrow = childFlexGrow !== undefined && Number\.isFinite\(configuredGrow\)[\s\S]{0,240}hasCustomLayoutWidth\s*\?\s*0/.test(publicRenderer));
check('Explicit auto Flex Basis is preserved in Canvas sizing', /result\.flexBasis = basisValue \|\| "0%"/.test(admin));

// Grid Container controls and Grid Item controls.
check('Grid Rows and Columns controls are present', /label>\s*<span>Grid Rows<\/span>[\s\S]{0,300}<span>Grid Columns<\/span>/.test(admin));
check('Grid Auto Flow supports row / column / dense options', /label="Grid Auto Flow"[\s\S]{0,350}row dense[\s\S]{0,100}column dense/.test(admin));
check('Grid parent exposes Justify Items and Align Items', /label="Justify Items"[\s\S]{0,650}label="Align Items"/.test(admin));
check('Grid parent exposes Justify Content and Align Content', /label="Justify Content"[\s\S]{0,900}label="Align Content"/.test(admin));
check('Grid parent exposes template and auto track sizing', /label="Grid Template Columns"[\s\S]{0,650}label="Grid Template Rows"[\s\S]{0,650}label="Auto Columns"[\s\S]{0,450}label="Auto Rows"/.test(admin));
check('Grid Item exposes Justify Self / Align Self / Column / Row', admin.includes('ControlGroup title="Grid Item"') && admin.includes('label="Justify Self"') && admin.includes('label="Align Self"') && admin.includes('label="Grid Column"') && admin.includes('label="Grid Row"'));
check('Grid style types support responsive item and container alignment', /justifyItems\?: ResponsiveValue<BuilderGridAlignment>/.test(types) && /justifySelf\?: ResponsiveValue<BuilderGridAlignment>/.test(types));
check('Canvas layout wrapper applies Grid justify-items', /justifyItems: style\.justifyItems/.test(admin));
check('Public layout wrapper applies responsive Grid justify-items', /justifyItems: "var\(--builder-layout-justify-items, stretch\)"/.test(publicRenderer) && /add\(layout, "justify-items", responsive\(style\.justifyItems, device\)/.test(publicRenderer));

// Canvas viewport, scaling and public fixed-width parity.
check('Canvas has fixed Desktop / Tablet / Mobile design viewport widths', /device === "tablet" \? 768 : device === "mobile" \? 390 : 1440/.test(admin));
check('Canvas fit scaling measures available panel width with ResizeObserver', /new ResizeObserver\(measureCanvas\)/.test(admin) && /availableWidth \/ canvasBaseWidth/.test(admin));
check('Canvas fit scale can go below 25 percent for narrow editor panes', /Math\.max\(0\.1, Math\.min\(1, availableWidth \/ canvasBaseWidth\)\)/.test(admin));
check('Canvas sizing effect reattaches when the document finishes loading', /\}, \[canvasBaseWidth, loading, previewMode\]\)/.test(admin));
check('Canvas scroll viewport is centered and scrollable rather than clipping fixed widths', /\.canvasScroll \{[\s\S]{0,220}justify-content: center;[\s\S]{0,180}overflow: auto/.test(adminCss));
check('Canvas preserves the 1440 / 768 / 390 CSS viewport and scales only its preview', /width: `\$\{canvasBaseWidth\}px`[\s\S]{0,120}zoom: canvasFitScale/.test(admin));
check('Canvas inner root does not clamp Section to 100 percent', /\.canvasElements \{[\s\S]{0,140}max-width: none;[\s\S]{0,100}overflow: visible/.test(adminCss));
check('Admin fixed-width root layout is centered and viewport-clamped', admin.includes('const centerFixedLayout = Boolean(') && admin.includes('marginLeft: style.marginLeft ?? (centerFixedLayout ? "auto"') && /maxWidth: hasFixedExplicitLayoutWidth\s+\? constrainCanvasMaxWidth\(style\.maxWidth \|\| widthValue \|\| basisValue\)/.test(admin));
check('Public fixed-width root layout is centered unless explicit alignment overrides it', /isFixedWidthRoot &&[\s\S]{0,500}!hasExplicitHorizontalAlign[\s\S]{0,500}add\(root, "margin", `\$\{marginTop\} auto/.test(publicRenderer));
check('Public fixed-width root layout clamps to requested width and viewport', /explicitRootMaxWidth \|\| \(isFixedExplicitLayoutWidth \? rawNodeStyle\.width : undefined\)/.test(publicRenderer) && /constrainedMaxWidth\(\s*explicitRootMaxWidth/.test(publicRenderer));
check('Public inner max-width remains separate from outer Section width', /add\(layout, "width", "100%"\)[\s\S]{0,180}add\(layout, "max-width", contentWidth === "full" \? "none" : containerWidth\)/.test(publicRenderer));
check('Lead Generation Form widget remains in Public Builder renderer', /import LeadGenerationForm from "@\/plugins\/connect-lead-generation\/components\/LeadGenerationForm"/.test(publicRenderer) && /node\.type === "lead-generation-form"/.test(publicRenderer));
check('Lead Generation City API is compatible with cacheComponents', !/export const dynamic\s*=/.test(leadOptionsRoute) && /Cache-Control.*no-store/.test(leadOptionsRoute));

console.log(`Builder Elementor-style Layout Parity audit passed: ${checks.length}/${checks.length}`);
for (const name of checks) console.log(`PASS ${name}`);
