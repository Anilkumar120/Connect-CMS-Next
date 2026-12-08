import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { DEFAULT_GLOBAL_STYLES } from "@/lib/builder/defaults";

const SETTING_KEY = "builder_global_styles_v1";
const ALLOWED_ROLES = ["SUPER_ADMIN", "ADMIN", "WEB_DESIGNER"] as const;

const colorSchema = z.object({
  id: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
  name: z.string().trim().min(1).max(80),
  value: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/),
}).strict();

const fontSchema = z.object({
  id: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
  name: z.string().trim().min(1).max(80),
  family: z.string().trim().min(1).max(300).refine(
    (value) => !/[;{}<>]/.test(value) && !/url\s*\(/i.test(value),
    "Font family contains unsupported CSS characters.",
  ),
  weight: z.string().max(20).optional(),
  size: z.string().max(40).optional(),
  lineHeight: z.string().max(40).optional(),
}).strict();

const globalStylesSchema = z.object({
  colors: z.array(colorSchema).max(100),
  fonts: z.array(fontSchema).max(100),
}).strict().superRefine((value, context) => {
  for (const key of ["colors", "fonts"] as const) {
    const ids = value[key].map((entry) => entry.id);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({ code: "custom", message: `Duplicate ${key} token IDs are not allowed.`, path: [key] });
    }
  }
});

function error(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

async function authorize() {
  const user = await getCurrentUser();
  if (!user || !user.isActive) return { response: error("Authentication required.", 401) };
  if (!ALLOWED_ROLES.includes(user.role as (typeof ALLOWED_ROLES)[number])) {
    return { response: error("You do not have permission to manage the Builder Design System.", 403) };
  }
  return { response: null };
}

export async function GET() {
  try {
    const auth = await authorize();
    if (auth.response) return auth.response;

    const setting = await prisma.siteSetting.findUnique({ where: { key: SETTING_KEY } });
    const parsed = globalStylesSchema.safeParse(setting?.value);
    const globalStyles = parsed.success ? parsed.data : DEFAULT_GLOBAL_STYLES;

    return NextResponse.json(
      { success: true, globalStyles },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (cause) {
    console.error("Builder global styles load error:", cause);
    return error("Unable to load the Builder Design System.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const originError = verifyRequestOrigin(request);
    if (originError) return originError;

    const auth = await authorize();
    if (auth.response) return auth.response;

    const body: unknown = await request.json();
    const parsedBody = z.object({ globalStyles: globalStylesSchema }).strict().safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { success: false, message: "Invalid Global Styles data.", errors: parsedBody.error.flatten() },
        { status: 400 },
      );
    }

    const globalStylesJson = JSON.parse(JSON.stringify(parsedBody.data.globalStyles));
    const saved = await prisma.siteSetting.upsert({
      where: { key: SETTING_KEY },
      create: { key: SETTING_KEY, value: globalStylesJson },
      update: { value: globalStylesJson },
    });

    const result = globalStylesSchema.parse(saved.value);
    return NextResponse.json(
      { success: true, message: "Global design system saved successfully.", globalStyles: result },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (cause) {
    console.error("Builder global styles save error:", cause);
    return error("Unable to save the Builder Design System.", 500);
  }
}
