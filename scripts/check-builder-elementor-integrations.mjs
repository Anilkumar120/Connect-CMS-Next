import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || process.cwd());
const read = (name) => {
  const full = path.join(root, name);
  if (!fs.existsSync(full)) throw new Error(`Missing file: ${name}`);
  return fs.readFileSync(full, "utf8");
};

const builder = read("src/components/admin/UniversalBuilder.tsx");
const controls = read("src/components/admin/BuilderFormControls.tsx");
const controlsCss = read("src/components/admin/BuilderFormControls.module.css");
const publicBuilder = read("src/components/public/PublicBuilderDocument.tsx");
const lottie = read("src/components/public/BuilderLottiePlayer.tsx");
const widgetCatalog = read("src/lib/builder/widgets.ts");
const advanced = [
  ["Form editor is wired into the main Builder inspector", builder.includes("<BuilderFormControls")],
  ["Form preview passes the form ID and unsaved preview data", builder.includes("formId={formId}") && builder.includes("previewData={previewDraft}")],
  ["Form inspector uses a single-column control layout", /\.controlGrid\{display:grid;grid-template-columns:minmax\(0,1fr\)/.test(controlsCss)],
  ["Form style panel exposes global color and font tokens", controls.includes("var(--builder-color-") && controls.includes("var(--builder-font-")],
  ["Canvas renders Lottie with the shared player", builder.includes("<BuilderLottiePlayer") && !builder.includes('label="Renderer"')],
  ["Public renderer uses the same Lottie player", publicBuilder.includes("<BuilderLottiePlayer")],
  ["Lottie player validates animation URLs and bounds playback speed", lottie.includes("safeAnimationUrl") && lottie.includes("Math.min(4")],
  ["Canvas and public Maps use the saved zoom level", builder.includes("&z=${zoom}&output=embed") && publicBuilder.includes("&z=${zoom}&output=embed")],
  ["Price Table Featured toggle is reflected in canvas and public view", builder.includes("const featured = Boolean(props.featured)") && publicBuilder.includes("const featured = Boolean(props.featured)") && builder.includes(">Featured</span>") && publicBuilder.includes(">Featured</span>")],
  ["Unused Image Resolution selectors are removed", !builder.includes('label="Image Resolution"')],
  ["Previous Advanced tab/page switcher changes are preserved", builder.includes('className={styles.pageSwitcherSelect}') && builder.includes('target.kind === "page"') && builder.includes('CONNECT_BUILDER_ELEMENTOR_LAYOUT_CLEANUP_V1')],
  ["Independent border corner controls are preserved", builder.includes('["topLeftRadius", "Top Left"]') && builder.includes('["bottomRightRadius", "Bottom Right"]')],
  ["Dynamic-link controls remain available in widget Content panels", builder.includes('value: "dynamic"') && builder.includes('value={String(node.props.dynamicLink')],
  ["Dynamic property bindings are resolved by the public renderer", publicBuilder.includes("resolveDynamicProps(node, postContext)")],
  ["Global Design System remains accessible from Builder", builder.includes("Manage Global Design System") && builder.includes("saveGlobalStylesToSite")],
  ["Element inspector retains Content, Style and Advanced tabs", builder.includes('["content", "style", "advanced"] as const') && builder.includes('activeInspectorTab === "style"') && builder.includes('activeInspectorTab === "advanced"')],
  ["Widget palette still contains the Elementor-style widget catalog", (widgetCatalog.match(/\{\s*type:\s*"[^"]+"\s*,\s*label:\s*"[^"]+"/g) || []).length >= 60],
];

let failures = 0;
for (const [label, passed] of advanced) {
  process.stdout.write(`${passed ? "PASS" : "FAIL"}  ${label}\n`);
  if (!passed) failures++;
}
if (failures) {
  process.stderr.write(`\nBuilder integration audit failed: ${failures} check(s).\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`\nBuilder integration audit passed: ${advanced.length} checks.\n`);
}
