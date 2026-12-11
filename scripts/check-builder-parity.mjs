import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), "utf8");
const fail = (message) => {
  console.error(`Builder audit failed: ${message}`);
  process.exitCode = 1;
};

const widgetsSource = read("src/lib/builder/widgets.ts");
const adminSource = read("src/components/admin/UniversalBuilder.tsx");
const publicSource = [
  read("src/components/public/PublicBuilderDocument.tsx"),
  read("src/lib/builder/public-layout.ts"),
].join("\n");
const adminLayoutSource = read("src/components/admin/AdminLayout.tsx");
const adminCss = read("src/components/admin/UniversalBuilder.module.css");
const publicTsx = read("src/components/public/PublicBuilderDocument.tsx");
const publicPosts = read("src/components/public/PublicBuilderPosts.tsx");
const lottiePlayer = read("src/components/public/BuilderLottiePlayer.tsx");

const definitions = [...widgetsSource.matchAll(/\{\s*type:\s*"([^"]+)"\s*,\s*label:\s*"([^"]+)"/g)]
  .map((match) => ({ type: match[1], label: match[2] }));
const internalMatch = widgetsSource.match(/const BUILDER_INTERNAL_WIDGET_TYPES = new Set\(\[(.*?)\]\);/s);
if (!internalMatch) {
  fail("the internal/compatibility widget list is missing");
}
const internalTypes = new Set(
  [...(internalMatch?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((match) => match[1]),
);
const palette = definitions.filter(({ type }) => !internalTypes.has(type));

if (definitions.length !== 67) {
  fail(`expected the audited 67 widget definitions, found ${definitions.length}`);
}
if (palette.length !== 63) {
  fail(`expected 63 insertable widgets after internal compatibility filtering, found ${palette.length}`);
}

for (const { type } of definitions) {
  if (!adminSource.includes(`"${type}"`) && !widgetsSource.includes(`"${type}"`)) {
    fail(`widget '${type}' has no editor/registry reference`);
  }
  if (!publicSource.includes(`"${type}"`) && !publicSource.includes(`'${type}'`)) {
    fail(`widget '${type}' has no public render/layout reference`);
  }
}

for (const type of ["row", "column", "sidebar", "star-rating"]) {
  if (!internalTypes.has(type)) fail(`internal widget '${type}' must remain hidden from new insertions`);
}

if (!/^\s*const isTemplateBuilder\s*=\s*\n\s*\^/.test(adminLayoutSource.slice(adminLayoutSource.indexOf("const isTemplateBuilder")))) {
  if (!adminLayoutSource.includes("/admin\\/builder\\/templates\\/(single|archive)\\/[^/]+")) {
    fail("Single/Archive template editor route detection is missing");
  }
}

for (const [name, source] of [
  ["UniversalBuilder.module.css", adminCss],
  ["PublicBuilderDocument.tsx", publicTsx],
]) {
  if (/!important/i.test(source)) fail(`${name} still contains !important`);
}

for (const obsoletePath of [
  "src/components/admin/PageBuilder.tsx",
  "src/lib/builder/render.ts",
]) {
  if (fs.existsSync(path.join(root, obsoletePath))) fail(`obsolete file remains: ${obsoletePath}`);
}

// Canvas/public parity guards for controls that were previously dead or mismatched.
if (/label="Image Resolution"/.test(adminSource) || /updateProps\("resolution"/.test(adminSource) || /updateCurrentBackground\("resolution"/.test(adminSource)) {
  fail("unsupported Image Resolution control is still exposed for arbitrary image URLs/backgrounds");
}
if (adminSource.includes('label="Renderer"') || adminSource.includes('updateProps("renderer"')) {
  fail("Lottie still exposes the nonfunctional renderer selector");
}
if (!adminSource.includes('BuilderLottiePlayer') || !publicTsx.includes('BuilderLottiePlayer') || !lottiePlayer.includes('dotlottie-wc')) {
  fail("canvas and public view must share the real Lottie player");
}
if (!adminSource.includes('Playback Speed') || !adminSource.includes('Playback Mode')) {
  fail("Lottie playback controls are missing");
}
if (!adminSource.includes('&z=${zoom}') || !publicTsx.includes('&z=${zoom}')) {
  fail("Google Maps zoom must be applied in both canvas and public view");
}
if (!adminSource.includes('const featured = Boolean(props.featured)') || !publicTsx.includes('const featured = Boolean(props.featured)')) {
  fail("Price Table Featured setting must render in canvas and public view");
}
if (!adminSource.includes('Slides Per View on this device') || !adminSource.includes('--builder-loop-carousel-slide-basis') || !publicTsx.includes('--builder-loop-carousel-slide-basis') || !publicPosts.includes('builder-loop-carousel-slide-basis')) {
  fail("Loop Carousel responsive Slides Per View must work in canvas and public view");
}
if (!publicTsx.includes('style={{ margin: 0, textAlign: styleProp("alignment"')) {
  fail("public Image widget must not apply the full image style twice to its outer figure");
}

if (process.exitCode) process.exit(process.exitCode);
console.log(`Builder audit passed: ${definitions.length} registered widget types; ${palette.length} exposed widgets; ${internalTypes.size} internal/compatibility types retained; template editor shell route present; Lottie, Maps zoom, Price Table featured, Loop Carousel responsive cards and Image figure parity checked; no !important in Builder CSS/public renderer; obsolete Admin editor removed.`);
