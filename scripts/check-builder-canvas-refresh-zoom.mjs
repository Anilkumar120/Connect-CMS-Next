import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || process.cwd());
const sourcePath = path.join(root, "src/components/admin/UniversalBuilder.tsx");
const source = fs.readFileSync(sourcePath, "utf8");
const checks = [
  ["canvas fit effect is present", /Canvas measurement runs after|Re-measure the canvas after/.test(source)],
  ["measurement is deferred until the next animation frame", /window\.requestAnimationFrame\(measureCanvas\)/.test(source)],
  ["measurement frame is cancelled on cleanup", /window\.cancelAnimationFrame\(frameId\)/.test(source)],
  ["layout width is measured from the scroll area", /scrollElement\.getBoundingClientRect\(\)\.width/.test(source)],
  ["parent width is included as a layout-ready fallback", /scrollElement\.parentElement\?\.getBoundingClientRect\(\)\.width/.test(source)],
  ["transient narrow measurements are ignored", /availableWidth < 240/.test(source)],
  ["canvas scale cannot collapse to 10 percent", /Math\.max\(0\.25, Math\.min\(1, availableWidth \/ canvasBaseWidth\)\)/.test(source)],
  ["ResizeObserver watches the canvas area", /observer\?\.observe\(scrollElement\)/.test(source)],
  ["ResizeObserver watches the parent layout area", /observer\?\.observe\(scrollElement\.parentElement\)/.test(source)],
  ["window resize schedules a fresh measurement", /addEventListener\("resize", scheduleMeasure\)/.test(source)],
  ["canvas keeps its responsive desktop/tablet/mobile base widths", /device === "tablet" \? 768 : device === "mobile" \? 390 : 1440/.test(source)],
  ["margin shorthand React warning fix remains included", !/put\("margin",/.test(source) && /marginTop: style\.marginTop/.test(source)],
  ["Add Section canvas control remains present", /canvasAddSectionButtonLarge/.test(source)],
];

let failed = 0;
for (const [label, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"} ${label}`);
  if (!passed) failed += 1;
}
console.log(`\n${checks.length - failed}/${checks.length} checks passed.`);
if (failed) process.exitCode = 1;
