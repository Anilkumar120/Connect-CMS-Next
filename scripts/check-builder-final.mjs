import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const projectRoot = path.resolve(process.argv[2] || process.cwd());
const checks = [
  { file: "scripts/check-builder-parity.mjs", args: [] },
  { file: "scripts/check-builder-form-parity.mjs", args: [projectRoot] },
  { file: "scripts/check-image-box-controls.mjs", args: [projectRoot] },
  { file: "scripts/check-builder-form-preview-types.mjs", args: [projectRoot] },
];

let failed = false;
for (const check of checks) {
  process.stdout.write(`\n=== ${check.file} ===\n`);
  const result = spawnSync(
    process.execPath,
    [path.join(projectRoot, check.file), ...check.args],
    { cwd: projectRoot, stdio: "inherit", windowsHide: true },
  );
  if (result.error) {
    process.stderr.write(`${check.file}: ${result.error.message}\n`);
    failed = true;
    continue;
  }
  if (result.status !== 0) failed = true;
}

if (failed) {
  process.stderr.write("\nFinal Builder audit failed. Review the failed checks above.\n");
  process.exitCode = 1;
} else {
  process.stdout.write("\nFinal Builder audit passed: all four static audit suites succeeded.\n");
}
