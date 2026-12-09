import { notFound } from "next/navigation";

import BroadbandSubscribersManager from "@/components/admin/BroadbandSubscribersManager";
import { getCurrentUser } from "@/lib/auth/session";

export const instant = false;

export default async function BroadbandSubscribersAdminPage() {
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "ADMIN"].includes(user.role)) notFound();
  return <BroadbandSubscribersManager />;
}
