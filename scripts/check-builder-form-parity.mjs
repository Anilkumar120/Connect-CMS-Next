import fs from "node:fs";
import path from "node:path";

const projectRoot = path.resolve(process.argv[2] || process.cwd());
const read = (relativePath) => {
  const filePath = path.join(projectRoot, relativePath);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Required project file is missing: ${relativePath}`);
  }
  return fs.readFileSync(filePath, "utf8");
};

const files = {
  builder: read("src/components/admin/UniversalBuilder.tsx"),
  controls: read("src/components/admin/BuilderFormControls.tsx"),
  publicForm: read("src/components/forms/PublicForm.tsx"),
  shortcode: read("src/components/public/PublicShortcodeWidget.tsx"),
  apiCreate: read("src/app/api/admin/forms/route.ts"),
  apiUpdate: read("src/app/api/admin/forms/[id]/route.ts"),
  submit: read("src/app/api/public/forms/[slug]/submit/route.ts"),
  download: read("src/app/api/public/forms/files/[submissionId]/[fileName]/route.ts"),
  fieldTypes: read("src/lib/forms.ts"),
  widgets: read("src/lib/builder/widgets.ts"),
};

const widgetDefinitions = [...files.widgets.matchAll(/\{\s*type:\s*"([^"]+)"\s*,\s*label:\s*"([^"]+)"/g)]
  .map((match) => ({ type: match[1], label: match[2] }));
const internalMatch = files.widgets.match(/const BUILDER_INTERNAL_WIDGET_TYPES = new Set\(\[([\s\S]*?)\]\);/);
const internalTypes = new Set(
  [...(internalMatch?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((match) => match[1]),
);
const paletteTypes = widgetDefinitions
  .map(({ type }) => type)
  .filter((type) => !internalTypes.has(type));

const checks = [
  ["Form widget uses the in-builder field editor", files.builder.includes("<BuilderFormControls")],
  ["Form changes update the canvas preview before saving", files.builder.includes("builderFormPreview") && files.builder.includes("onPreviewChange={updateBuilderFormPreview}") && files.builder.includes("previewData={previewDraft}") && files.controls.includes("onPreviewChange(form.id") && files.shortcode.includes("previewData")],
  ["Canvas Form preview receives the selected form ID (not only a shortcode string)", /<PublicShortcodeWidget[\s\S]*?formId={formId}[\s\S]*?previewData={previewDraft}/.test(files.builder)],
  ["Admin Builder can choose existing Draft and Published forms", files.builder.includes('form.status === "ARCHIVED"') && !files.builder.includes('form.status !== "PUBLISHED"') && files.builder.includes(`status: typeof form.status === "string" ? form.status : "DRAFT"`)],
  ["Form inspector includes Elementor-style generic Advanced controls", files.builder.includes("<BuilderFormControls") && files.builder.includes("activeTab={activeInspectorTab}") && files.builder.includes(`activeInspectorTab === "advanced" ? renderAdvancedPanel()` )],
  ["Form Style controls use one full-width column", /\.controlGrid\{display:grid;grid-template-columns:minmax\(0,1fr\)/.test(fs.readFileSync(path.join(projectRoot, "src/components/admin/BuilderFormControls.module.css"), "utf8"))],
  ["Form Style controls can use site-wide Global Color tokens", files.builder.includes("globalColors={globalStyles.colors}") && files.controls.includes("var(--builder-color-") && files.controls.includes("globalColors={globalColors}")],
  ["Form typography controls can use site-wide Global Font tokens", files.builder.includes("globalFonts={globalStyles.fonts}") && files.controls.includes("var(--builder-font-") && files.controls.includes("globalFonts={globalFonts}")],
  ["Form actions support dynamic email recipients from Email fields", files.controls.includes("To Recipient Source") && files.controls.includes("CC Recipient Source") && files.controls.includes("To Email Field") && files.controls.includes("Reply-To Email Field")],
  ["Draft form preview uses the authenticated admin form API", files.shortcode.includes("/api/admin/forms/") && files.shortcode.includes("preview && formId")],
  ["Public renderer uses the published shortcode endpoint", files.shortcode.includes("/api/public/builder/shortcode")],
  ["Field repeater supports drag/drop and move up/down", files.controls.includes("onDragStart") && files.controls.includes("onDrop") && files.controls.includes("reorderField") && files.controls.includes("function moveField")],
  ["Field repeater supports add, duplicate and delete", files.controls.includes("function addField") && files.controls.includes("function duplicateField") && files.controls.includes("function removeField")],
  ["Builder exposes 63 Elementor-style widgets and hides four legacy duplicates", widgetDefinitions.length === 67 && paletteTypes.length === 63 && internalTypes.size === 4 && ["row", "column", "star-rating", "sidebar"].every((type) => internalTypes.has(type) && !paletteTypes.includes(type))],
  ["Form supports Elementor field types including Recaptcha, Honeypot and Step", ["password", "html", "hidden", "page-break", "recaptcha", "recaptcha_v3", "honeypot"].every((type) => files.fieldTypes.includes(`\"${type}\"`))],
  ["Form fields support desktop, tablet and mobile column widths", files.controls.includes("Tablet Column Width") && files.controls.includes("Mobile Column Width") && files.publicForm.includes("--form-column-span-tablet") && files.publicForm.includes("--form-column-span-mobile") && files.apiCreate.includes("columnWidthMobile") && files.apiUpdate.includes("columnWidthMobile")],
  ["Select field supports multiple choices in editor, public renderer and server validation", files.controls.includes("Allow multiple selections") && files.publicForm.includes("field.multiple === true") && files.submit.includes("allowMultiple") && files.submit.includes("field.multiple === true")],
  ["Form background, labels, inputs, HTML, buttons and messages have Style controls", ["formBackground", "formBorderRadius", "labelColor", "fieldBackground", "fieldFocusColor", "htmlColor", "buttonHoverBackground", "successMessageColor"].every((key) => files.controls.includes(key))],
  ["Button Content controls include size, column width, alignment and text", ["Button Size", "Button Column Width", "Button Alignment", "Submit Button Text"].every((label) => files.controls.includes(label)) && files.publicForm.includes("buttonColumnWidth")],
  ["Button Style includes normal/hover typography, color and border controls", ["buttonTextColor", "buttonHoverTextColor", "buttonBackground", "buttonHoverBackground", "buttonBorderRadius", "buttonFontSize"].every((key) => files.controls.includes(key))],
  ["Button width and alignment are no longer duplicated in the Style tab", files.controls.includes("Button size, column width and alignment are configured in Content") && !files.controls.includes('label="Width" value={formStyles.buttonWidth}')],
  ["reCAPTCHA V2 is rendered and verified on the server", files.publicForm.includes('className="g-recaptcha"') && files.publicForm.includes("_recaptchaV2Token") && files.submit.includes("_recaptchaV2Token") && files.submit.includes("result.success !== true")],
  ["reCAPTCHA V3 supports field-level site key/score and server verification", files.controls.includes("Google reCAPTCHA Site Key") && files.publicForm.includes("recaptchaV3Field") && files.submit.includes("recaptchaV3Field?.minimumScore") && files.submit.includes("connect_form_submit")],
  ["Honeypot field stays hidden and is handled by the server", files.controls.includes('value: "honeypot"') && files.publicForm.includes('field.type === "honeypot"') && files.submit.includes('body.get("_website")')],
  ["Multi-step form has validation, step indicator and navigation", files.publicForm.includes("validateCurrentStep") && files.publicForm.includes("setActiveStep") && files.publicForm.includes("stepIndicatorType")],
  ["Form actions support email notification and post-submit redirect", files.controls.includes("Send email notification") && files.controls.includes("Redirect URL (optional)") && files.submit.includes("redirectUrl: safeRedirect")],
  ["Password values are redacted in stored submissions", files.submit.includes("[not stored for security]")],
  ["File uploads validate extensions and configured size", files.submit.includes("allowedFileTypes") && files.submit.includes("configuredMaxFileSize")],
  ["Vercel file uploads use private Blob storage", files.submit.includes("putBlob") && files.submit.includes('access: "private"')],
  ["Private file download checks submission ownership before streaming", files.download.includes("formSubmission.findUnique") && files.download.includes("getBlob") && files.download.includes('access: "private"')],
  ["Admin form APIs accept field layout, captcha keys and design settings", ["columnWidthTablet", "columnWidthMobile", "siteKey", "minimumScore"].every((key) => files.apiCreate.includes(key) && files.apiUpdate.includes(key)) && files.apiCreate.includes("styles:") && files.apiUpdate.includes("styles")],
];

let failures = 0;
for (const [label, passed] of checks) {
  process.stdout.write(`${passed ? "PASS" : "FAIL"}  ${label}\n`);
  if (!passed) failures += 1;
}

if (failures) {
  process.stderr.write(`\nForm parity audit failed: ${failures} check(s) need attention.\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`\nForm parity audit passed: ${checks.length} checks.\n`);
}
