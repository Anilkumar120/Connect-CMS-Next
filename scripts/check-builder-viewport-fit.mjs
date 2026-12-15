import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
const adminPath = path.join(root, "src/components/admin/UniversalBuilder.tsx");
const publicPath = path.join(root, "src/components/public/PublicBuilderDocument.tsx");
const admin = fs.readFileSync(adminPath, "utf8");
const publicSource = fs.readFileSync(publicPath, "utf8");
const checks = [];
const check = (name, condition) => checks.push({ name, pass: Boolean(condition) });

check(
  "Admin fixed-width layout nodes clamp to their parent viewport",
  admin.includes("maxWidth: hasFixedExplicitLayoutWidth\n      ? constrainCanvasMaxWidth(style.maxWidth || widthValue || basisValue)"),
);
check(
  "Admin custom Flex Row basis is capped by the parent viewport",
  admin.includes("style.maxWidth || (hasExplicitBasis ? basisValue : widthValue)"),
);
check(
  "Canvas fit scale can reduce below 25 percent for narrow editor panes",
  admin.includes("Math.max(0.1, Math.min(1, availableWidth / canvasBaseWidth))"),
);
check(
  "Canvas viewport measures its available width",
  admin.includes("scrollElement.clientWidth - horizontalPadding"),
);
check(
  "Canvas design width is retained separately from visual fit scale",
  admin.includes("width: `${canvasBaseWidth}px`") && admin.includes("zoom: canvasFitScale"),
);
check(
  "Canvas fit measurement re-runs after document load",
  admin.indexOf("const loading = loadedDocumentKey !== documentKey;") < admin.indexOf("}, [canvasBaseWidth, loading, previewMode]);"),
);
check(
  "Public fixed-width layout roots use their saved Width as a viewport max-width ceiling",
  publicSource.includes("explicitRootMaxWidth || (isFixedExplicitLayoutWidth ? rawNodeStyle.width : undefined)"),
);
check(
  "Public max-width helper uses min(100%, requested width)",
  publicSource.includes("return `min(100%, ${normalized})`;"),
);
check(
  "Public root fixed-width sections remain centered by auto margins",
  publicSource.includes('add(root, "margin", `${marginTop} auto ${marginBottom} auto`);'),
);
check(
  "Public inner content width remains independent from the outer width",
  publicSource.includes('add(layout, "max-width", contentWidth === "full" ? "none" : containerWidth);'),
);
check(
  "Public document prevents horizontal page overflow",
  publicSource.includes('overflowX: "clip"'),
);
check(
  "New Connection Form widget remains registered in the public renderer",
  publicSource.includes("lead-generation-form") || publicSource.includes("LeadGenerationForm"),
);

const failed = checks.filter((item) => !item.pass);
console.log(`Builder viewport-fit audit: ${checks.length - failed.length}/${checks.length} passed`);
for (const item of checks) console.log(`${item.pass ? "PASS" : "FAIL"} ${item.name}`);
if (failed.length) process.exit(1);
