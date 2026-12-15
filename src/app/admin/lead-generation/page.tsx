import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import LeadGenerationManager from "@/plugins/connect-lead-generation/components/LeadGenerationManager";

export const instant = false;

export default async function LeadGenerationAdminPage() {
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "ADMIN", "EDITOR"].includes(user.role)) notFound();
  return <LeadGenerationManager canEditSettings={["SUPER_ADMIN", "ADMIN"].includes(user.role)} />;
}
