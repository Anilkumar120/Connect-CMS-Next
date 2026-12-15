import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";
import { getLeadGenerationSettings } from "@/plugins/connect-lead-generation/services/settings";
import { syncLeadToCmss } from "@/plugins/connect-lead-generation/services/sync-cmss";

const submissionSchema = z.object({
  name: z.string().trim().min(1).max(160),
  phone: z.string().regex(/^\d{10}$/),
  email: z.string().trim().max(254).optional().default(""),
  city: z.string().trim().min(2).max(100),
  connectionType: z.string().trim().min(1).max(50),
  customerType: z.string().trim().max(12).optional().default("3"),
  pageId: z.string().trim().max(100).optional().default("new"),
  utmSource: z.string().trim().max(255).optional().default(""),
  utmMedium: z.string().trim().max(255).optional().default(""),
  utmCampaign: z.string().trim().max(255).optional().default(""),
  referrer: z.string().trim().max(1000).optional().default(""),
  website: z.string().max(200).optional().default(""),
}).superRefine((value, context) => {
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) {
    context.addIssue({ code: "custom", path: ["email"], message: "Enter a valid email address." });
  }
});

const requestWindows = new Map<string, { count: number; resetAt: number }>();

function getRequestKey(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

function allowRequest(key: string) {
  const now = Date.now();
  const current = requestWindows.get(key);
  if (!current || current.resetAt <= now) {
    if (requestWindows.size > 5000) {
      for (const [ip, window] of requestWindows) {
        if (window.resetAt <= now) requestWindows.delete(ip);
      }
    }
    requestWindows.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (current.count >= 8) return false;
  current.count += 1;
  return true;
}

export async function POST(request: NextRequest) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;
  if (!allowRequest(getRequestKey(request))) {
    return NextResponse.json({ success: false, message: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const parsed = submissionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error.issues[0]?.message || "Please check the entered details." }, { status: 400 });
  }
  if (parsed.data.website.trim()) {
    return NextResponse.json({ success: false, message: "Submission not accepted." }, { status: 400 });
  }

  try {
    const settings = await getLeadGenerationSettings();
    const connectionType = settings.connectionTypes.find((item) => item.code === parsed.data.connectionType);
    if (!connectionType) {
      return NextResponse.json({ success: false, message: "Please select a valid connection type." }, { status: 400 });
    }

    const lead = await prisma.leadGenerationLead.create({
      data: {
        name: parsed.data.name,
        mobile: parsed.data.phone,
        email: parsed.data.email || null,
        city: parsed.data.city,
        customerType: connectionType.customerType || settings.customerType,
        connectionType: connectionType.code,
        pageId: parsed.data.pageId || "new",
        referer: parsed.data.referrer || request.headers.get("referer")?.slice(0, 1000) || null,
        utmSource: parsed.data.utmSource || null,
        utmMedium: parsed.data.utmMedium || null,
        utmCampaign: parsed.data.utmCampaign || null,
        status: "NEW",
        integrationStatus: "NOT_CONFIGURED",
        integrationMessage: null,
      },
    });

    const integration = await syncLeadToCmss(lead, connectionType, settings);
    await prisma.leadGenerationLead.update({
      where: { id: lead.id },
      data: {
        integrationStatus: integration.status,
        integrationMessage: integration.message,
        integrationResponseCode: integration.responseCode,
      },
    });

    return NextResponse.json({
      success: true,
      leadId: lead.id,
      message: settings.successMessage,
      redirectUrl: settings.thankYouUrl,
      integrationStatus: integration.status,
    }, { status: 201 });
  } catch (error) {
    console.error("New connection lead submission failed:", error);
    return NextResponse.json({ success: false, message: "Unable to submit your details right now. Please try again." }, { status: 500 });
  }
}
