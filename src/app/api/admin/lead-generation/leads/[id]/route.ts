import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };
const updateSchema = z.object({ status: z.enum(["NEW", "CONTACTED", "CONVERTED", "CLOSED", "SPAM"]) });

export async function PATCH(request: NextRequest, context: Context) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "ADMIN", "EDITOR"].includes(user.role)) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }
  const { id: rawId } = await context.params;
  if (!/^\d{1,10}$/.test(rawId)) return NextResponse.json({ success: false, message: "Invalid lead ID." }, { status: 400 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid lead status." }, { status: 400 });
  try {
    const lead = await prisma.leadGenerationLead.update({ where: { id: Number(rawId) }, data: { status: parsed.data.status } });
    return NextResponse.json({ success: true, lead });
  } catch (error) {
    console.error("Update Lead Generation lead failed:", error);
    return NextResponse.json({ success: false, message: "Unable to update lead." }, { status: 500 });
  }
}
