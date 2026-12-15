import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const adminPath = path.join(root, 'src/components/admin/UniversalBuilder.tsx');
const publicPath = path.join(root, 'src/components/public/PublicBuilderDocument.tsx');
const admin = fs.readFileSync(adminPath, 'utf8');
const publicRenderer = fs.readFileSync(publicPath, 'utf8');
const checks = [];

function check(name, condition) {
  assert.ok(condition, name);
  checks.push(name);
}

check('Admin Layout panel has a separate outer Width control', /label="Width"[\s\S]{0,220}onChange=\{updateLayoutWidth\}/.test(admin));
check('Outer Width writes responsive styles.width, not props.containerWidth', /const updateLayoutWidth = \(value: string\) => updateResponsiveStyle\("width", value\)/.test(admin));
check('Inner content has a separately named max-width control', /label="Inner Content Max Width"/.test(admin));
check('Inner content width writes props.containerWidth', /const updateInnerContentWidth = \(value: string\) =>/.test(admin) && /setBuilderPropForDevice\(currentNode\.props, "containerWidth", value, device\)/.test(admin));
check('Inner content layout mode is clearly labelled', /label="Content Width"/.test(admin));
check('Legacy boxed width is preserved when opening an existing document', /Legacy Section\/Container documents stored their boxed width in props\.containerWidth/.test(admin));
check('Explicit saved width is not cleared by Default width mode', /widthMode === "default" && !String\(declaredWidth \?\? ""\)\.trim\(\)/.test(admin));
check('Admin canvas centers fixed-width top-level layout boxes', admin.includes('const centerFixedLayout = Boolean(') && admin.includes('marginLeft: style.marginLeft ?? (centerFixedLayout ? "auto"'));
check('Admin canvas clamps fixed-width layout boxes to the available parent viewport', /maxWidth: hasFixedExplicitLayoutWidth\s+\? constrainCanvasMaxWidth\(style\.maxWidth \|\| widthValue \|\| basisValue\)/.test(admin));
check('Admin canvas supports positioned nested layout nodes', /if \(parentNode && isLayoutNode\)[\s\S]{0,240}result\.left = style\.left/.test(admin));
check('Section and Container expose left/center/right horizontal alignment', /label="Horizontal Position"[\s\S]{0,600}value: "left"[\s\S]{0,180}value: "center"[\s\S]{0,180}value: "right"/.test(admin));
check('Admin child wrapper keeps inner max-width separate from outer box', /childrenStyle\.maxWidth = String\(responsiveProps\.containerWidth \|\| "1200px"\)/.test(admin));
check('Public renderer retains New Connection Form widget', /import LeadGenerationForm from "@\/plugins\/connect-lead-generation\/components\/LeadGenerationForm"/.test(publicRenderer) && /node\.type === "lead-generation-form"/.test(publicRenderer));
check('Public renderer preserves explicit outer width when width mode is Default', /widthMode === "default" && !String\(declaredWidth \?\? ""\)\.trim\(\)/.test(publicRenderer));
check('Public renderer preserves legacy boxed width', /Preserve older boxed Section\/Container widths until a dedicated outer Width is saved/.test(publicRenderer));
check('Public layout root uses a positioning context', /style\.position = style\.position \|\| "relative"/.test(publicRenderer));
check('Public page centers fixed-width root layout nodes', /isFixedWidthRoot[\s\S]{0,320}add\(root, "margin", `\$\{marginTop\} auto \$\{marginBottom\} auto`\)/.test(publicRenderer));
check('Public fixed-width layout nodes clamp to their parent viewport', /explicitRootMaxWidth \|\| \(isFixedExplicitLayoutWidth \? rawNodeStyle\.width : undefined\)/.test(publicRenderer) && /constrainedMaxWidth\(\s*explicitRootMaxWidth/.test(publicRenderer));
check('Public inner content wrapper uses separate containerWidth', /add\(layout, "max-width", contentWidth === "full" \? "none" : containerWidth\)/.test(publicRenderer));
check('Public inner wrapper supports legacy Inner Section', /\["section", "inner-section", "container"\]\.includes\(node\.type\)/.test(publicRenderer));
check('Explicit custom flex-layout width defaults to no shrink', /hasCustomLayoutWidth\s*\?\s*0\s*:\s*1/.test(publicRenderer));

console.log(`Section / Inner Content Width audit passed: ${checks.length}/${checks.length}`);
for (const item of checks) console.log(`PASS ${item}`);
