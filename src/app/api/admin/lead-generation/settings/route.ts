import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { getLeadGenerationSettings, saveLeadGenerationSettings } from "@/plugins/connect-lead-generation/services/settings";

const optionSchema = z.object({
  code: z.string().trim().min(1).max(50).regex(/^[a-zA-Z0-9_-]+$/),
  label: z.string().trim().min(1).max(120),
  customerType: z.string().trim().regex(/^\d{1,8}$/).default("3"),
});
const settingsSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).default(""),
  submitLabel: z.string().trim().min(1).max(60),
  successMessage: z.string().trim().min(1).max(500),
  thankYouUrl: z.string().trim().min(1).max(500).refine((value) => value.startsWith("/") && !value.startsWith("//"), "Thank-you URL must be a path on this website."),
  customerType: z.string().trim().regex(/^\d{1,8}$/).default("3"),
  connectionTypes: z.array(optionSchema).max(200),
}).superRefine((settings, context) => {
  const codes = settings.connectionTypes.map((item) => item.code);
  if (new Set(codes).size !== codes.length) {
    context.addIssue({ code: "custom", path: ["connectionTypes"], message: "Connection type codes must be unique." });
  }
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "ADMIN", "EDITOR"].includes(user.role)) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }
  const settings = await getLeadGenerationSettings();
  return NextResponse.json({ success: true, settings });
}

export async function PUT(request: NextRequest) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "ADMIN"].includes(user.role)) {
    return NextResponse.json({ success: false, message: "Only administrators can update Lead Generation settings." }, { status: 403 });
  }
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error.issues[0]?.message || "Invalid settings." }, { status: 400 });
  }
  try {
    await saveLeadGenerationSettings(parsed.data);
    return NextResponse.json({ success: true, message: "Lead Generation settings saved." });
  } catch (error) {
    console.error("Save Lead Generation settings failed:", error);
    return NextResponse.json({ success: false, message: "Unable to save Lead Generation settings." }, { status: 500 });
  }
}
