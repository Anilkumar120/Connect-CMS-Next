#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || process.cwd());
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const checks = [];
const check = (label, condition) => checks.push({ label, pass: Boolean(condition) });
const count = (value, pattern) => [...value.matchAll(pattern)].length;

const adminMenu = read('src/components/admin/AdminMenu.tsx');
const appearancePage = read('src/app/admin/appearance/page.tsx');
const adminDashboard = read('src/app/admin/page.tsx');
const richEditor = read('src/components/admin/BuilderRichTextEditor.tsx');
const universal = read('src/components/admin/UniversalBuilder.tsx');
const publicDoc = read('src/components/public/PublicBuilderDocument.tsx');
const sanitizer = read('src/lib/builder/rich-text.ts');
const alert = read('src/components/public/PublicBuilderAlert.tsx');
const tabs = read('src/components/public/PublicBuilderTabs.tsx');
const formControls = read('src/components/admin/BuilderFormControls.tsx');
const publicForm = read('src/components/forms/PublicForm.tsx');

check('Sidebar has exactly one Theme Builder link to the shared appearance hub', count(adminMenu, /href:\s*["']\/admin\/appearance["']/g) === 1 && /title:\s*["']Theme Builder["']/.test(adminMenu));
check('Duplicate Appearance sidebar label is removed', !/title:\s*["']Appearance["']/.test(adminMenu));
check('Shared hub page title is Theme Builder', /<h1>Theme Builder<\/h1>/.test(appearancePage));
check('Admin dashboard quick action uses the same Theme Builder name', /<strong>Theme Builder<\/strong>/.test(adminDashboard));
check('Local TinyMCE runtime asset is present', fs.existsSync(path.join(root, 'public/tinymce/tinymce.min.js')));
check('TinyMCE editor supports configurable height and placeholder', /height\?: number/.test(richEditor) && /minHeight\?: number/.test(richEditor) && /placeholder\?: string/.test(richEditor));
check('Dynamic Content menu can be enabled or disabled per field', /enableDynamicContent\?: boolean/.test(richEditor) && /if \(enableDynamicContent\)/.test(richEditor));
check('TinyMCE formatting toolbar retains links, media, tables, lists and code view', /fontfamily fontsize/.test(richEditor) && /bullist numlist/.test(richEditor) && /link image media table/.test(richEditor) && /visualblocks code fullscreen/.test(richEditor));
check('Shared sanitizer blocks unsafe URL schemes and restricts iframe hosts', /allowedSchemes:\s*\["http", "https", "mailto", "tel"\]/.test(sanitizer) && /allowedIframeHostnames/.test(sanitizer));
check('Shared sanitizer preserves Dynamic Content markers and safe inline formatting', /data-builder-dynamic/.test(sanitizer) && /font-size/.test(sanitizer) && /text-align/.test(sanitizer) && /span:\s*\[[^\]]*style/.test(sanitizer));
check('Text widget keeps the existing TinyMCE editor', /node\.type === "text"/.test(universal) && /<BuilderRichTextEditor/.test(universal));
check('Icon Box and Image Box descriptions use WYSIWYG controls', count(universal, /Short Description \(Rich Text\)/g) >= 2);
check('Alert, Testimonial, CTA, Flip Box and other description controls use WYSIWYG', ['Message / Description','Quote (Rich Text)','Description (Rich Text)','Front Description (Rich Text)','Back Description (Rich Text)','Author Biography (Rich Text)'].every((label) => universal.includes(label)));
check('Accordion, Tabs, Toggle and Price List content use WYSIWYG controls', /BuilderRichTextEditor[^]*?updateRepeaterItem\(index, \{ content: value \}\)/.test(universal) && /Description \(Rich Text\)/.test(universal));
check('Slides use the shared TinyMCE editor', /BuilderRichTextEditor/.test(universal) && /updateSlide\(slideIndex, "description", value\)/.test(universal));
check('Raw HTML widget remains a code textarea', /label="HTML Content"[\s\S]{0,500}<textarea/.test(universal));
check('Shortcode widget remains a raw shortcode textarea', /label="Shortcode"[\s\S]{0,400}<textarea/.test(universal));
check('Public renderer sanitizes and resolves Dynamic Content for rich HTML fields', /richTextValue\s*=/.test(publicDoc) && /sanitizeBuilderRichText/.test(publicDoc) && /resolveInlineDynamicContent\(sanitizeBuilderRichText/.test(publicDoc));
check('Public Alert accepts pre-sanitized rich message HTML', /messageHtml\?: string/.test(alert) && /dangerouslySetInnerHTML/.test(alert));
check('Public Tabs renders already-sanitized rich HTML', /dangerouslySetInnerHTML/.test(tabs));
check('Form description uses WYSIWYG with Dynamic tags disabled', /BuilderRichTextEditor/.test(formControls) && /enableDynamicContent=\{false\}/.test(formControls));
check('Public Form description is sanitized before HTML rendering', /sanitizeBuilderRichText\(description\)/.test(publicForm) && /dangerouslySetInnerHTML/.test(publicForm));
check('Previous Form preview state scope fix remains present', /builderFormPreview\?: \{ formId: string; draft: BuilderFormPreviewDraft \} \| null/.test(universal) && /builderFormPreview=\{builderFormPreview\}/.test(universal));
check('Previous page switcher and corner-radius controls remain present', /pageSwitcherSelect/.test(universal) && /topLeftRadius/.test(universal) && /bottomRightRadius/.test(universal));
check('Image Box media picker, upload and remove controls remain present', /node\.type === "image-box"[\s\S]*?Media Library[\s\S]*?Upload Image[\s\S]*?Remove Image/.test(universal));

let failed = 0;
for (const item of checks) {
  console.log(`${item.pass ? 'PASS' : 'FAIL'} ${item.label}`);
  if (!item.pass) failed += 1;
}
console.log(`\nTheme Builder + WYSIWYG audit: ${checks.length - failed}/${checks.length} passed`);
if (failed) process.exit(1);
