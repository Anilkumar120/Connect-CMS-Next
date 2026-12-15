import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");
const checks = [
  ["Lead Generation widget is registered", read("src/lib/builder/widgets.ts").includes('type: "lead-generation-form"')],
  ["Admin canvas previews the plugin form without submissions", read("src/components/admin/UniversalBuilder.tsx").includes("<LeadGenerationForm preview />")],
  ["Public Builder renders the plugin form", read("src/components/public/PublicBuilderDocument.tsx").includes("<LeadGenerationForm />")],
  ["Shortcode embed is registered", read("src/components/public/PublicShortcodeWidget.tsx").includes("connect_lead_generation")],
  ["Public API validates and stores leads locally", read("src/app/api/public/lead-generation/submit/route.ts").includes("prisma.leadGenerationLead.create")],
  ["CMSS lead sync requires HTTPS", read("src/plugins/connect-lead-generation/services/sync-cmss.ts").includes('url.protocol !== "https:"')],
  ["Lead settings are stored in existing SiteSetting model", read("src/plugins/connect-lead-generation/services/settings.ts").includes("prisma.siteSetting.upsert")],
  ["Admin lead status management is wired", read("src/app/api/admin/lead-generation/leads/[id]/route.ts").includes("prisma.leadGenerationLead.update")],
  ["MySQL and PostgreSQL LeadGenerationLead models exist", read("prisma/schema.prisma").includes("model LeadGenerationLead") && read("prisma/postgres/schema.prisma").includes("model LeadGenerationLead")],
  ["MySQL and PostgreSQL migrations exist", fs.existsSync("prisma/migrations/20261215124800_add_lead_generation_plugin/migration.sql") && fs.existsSync("prisma/postgres/migrations/20261215124800_add_lead_generation_plugin/migration.sql")],
  ["Existing payment helper imports remain backward compatible", read("src/lib/payments.ts").includes("@/plugins/connect-payments/payments")],
  ["Payment gateway registry does not claim a ready checkout", read("src/plugins/connect-payments/gateways/registry.ts").includes("checkoutAdapterImplemented: false")],
];

let failures = 0;
for (const [label, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}`);
  if (!passed) failures += 1;
}
if (failures) {
  console.error(`\nConnect plugin audit failed: ${failures} check(s).`);
  process.exitCode = 1;
} else {
  console.log(`\nConnect plugin audit passed: ${checks.length} checks.`);
}
