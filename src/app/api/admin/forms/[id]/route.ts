
import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";
import { FORM_FIELD_TYPES, normalizeFormSlug } from "@/lib/forms";

type Context = {
  params: Promise<{ id: string }>;
};

const editors = ["SUPER_ADMIN", "ADMIN", "EDITOR"];
const admins = ["SUPER_ADMIN", "ADMIN"];

// Maximum options supported by Dropdown and Multi Select.
const MAX_FIELD_OPTIONS = 100000;
const MAX_FORM_FIELDS = 500;
const LABEL_OPTIONAL_FIELD_TYPES = new Set(["hidden", "html", "divider", "page-break", "recaptcha", "recaptcha_v3", "honeypot"]);

const fieldSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-zA-Z0-9_-]+$/),

  label: z.string().trim().max(200).optional().default(""),

  showLabel: z.boolean().optional().default(true),

  type: z.enum(FORM_FIELD_TYPES),

  required: z.boolean().optional(),

  placeholder: z.string().max(500).optional(),

  // Dropdown / Multi Select: Up to 100,000 options.
  options: z
    .array(z.string().max(200))
    .max(MAX_FIELD_OPTIONS, {
      message: `A field can have maximum ${MAX_FIELD_OPTIONS} options.`,
    })
    .optional(),

  // Elementor-style field settings; optional so earlier saved forms remain valid.
  min: z.number().finite().optional(),
  max: z.number().finite().optional(),
  content: z.string().max(20000).optional(),
  defaultValue: z.string().max(5000).optional(),
  columnWidth: z.union([z.literal(3), z.literal(4), z.literal(6), z.literal(8), z.literal(9), z.literal(12)]).optional(),
  columnWidthTablet: z.union([z.literal(3), z.literal(4), z.literal(6), z.literal(8), z.literal(9), z.literal(12)]).optional(),
  columnWidthMobile: z.union([z.literal(3), z.literal(4), z.literal(6), z.literal(8), z.literal(9), z.literal(12)]).optional(),
  siteKey: z.string().max(255).optional(),
  minimumScore: z.number().finite().min(0.1).max(0.9).optional(),
  rows: z.number().int().min(2).max(20).optional(),
  acceptanceText: z.string().max(2000).optional(),
  allowedFileTypes: z.string().max(500).optional(),
  maxFileSize: z.number().finite().min(1).max(10).optional(),
  multiple: z.boolean().optional(),
  helpText: z.string().max(2000).optional(),
  cssClass: z.string().max(500).optional(),
}).superRefine((field, context) => {
  if (
    field.showLabel !== false &&
    !LABEL_OPTIONAL_FIELD_TYPES.has(field.type) &&
    !field.label.trim()
  ) {
    context.addIssue({
      code: "custom",
      path: ["label"],
      message: "Enter a field label or turn off Show Label.",
    });
  }

  if (
    field.min !== undefined &&
    field.max !== undefined &&
    field.min > field.max
  ) {
    context.addIssue({
      code: "custom",
      path: ["max"],
      message: "Maximum value cannot be less than minimum value.",
    });
  }
});

// Validate all form fields and prevent duplicate IDs.
const fieldsSchema = z
  .array(fieldSchema)
  .max(MAX_FORM_FIELDS)
  .superRefine((fields, context) => {
    const seen = new Set<string>();

    fields.forEach((field, index) => {
      if (seen.has(field.id)) {
        context.addIssue({
          code: "custom",
          path: [index, "id"],
          message: "Field IDs must be unique.",
        });
      }

      seen.add(field.id);
    });
  });

const updateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),

  slug: z.string().trim().min(1).max(200).optional(),

  description: z.string().max(10000).optional(),

  fields: fieldsSchema.optional(),

  settings: z.record(z.string(), z.unknown()).nullable().optional(),

  styles: z.record(z.string(), z.unknown()).nullable().optional(),

  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),

  action: z.enum(["TRASH", "RESTORE"]).optional(),
});

// GET: Fetch individual form.
export async function GET(
  _request: NextRequest,
  context: Context
) {
  try {
    const user = await getCurrentUser();

    if (!user || !editors.includes(user.role)) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized.",
        },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const form = await prisma.form.findUnique({
      where: { id },
    });

    if (!form) {
      return NextResponse.json(
        {
          success: false,
          message: "Form not found.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      form,
    });
  } catch (error) {
    console.error("Fetch form failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch form.",
      },
      { status: 500 }
    );
  }
}

// PATCH: Update form, save fields, trash or restore.
export async function PATCH(
  request: NextRequest,
  context: Context
) {
  const originError = verifyRequestOrigin(request);

  if (originError) {
    return originError;
  }

  try {
    const user = await getCurrentUser();

    if (!user || !editors.includes(user.role)) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized.",
        },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    // Parse request body.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON request body.",
        },
        { status: 400 }
      );
    }

    // Validate form data.
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ??
            "Invalid form.",
          errors: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Only administrators can trash forms.
    if (
      data.action === "TRASH" &&
      !admins.includes(user.role)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Only administrators can delete forms.",
        },
        { status: 403 }
      );
    }

    // Validate slug.
    if (
      data.slug !== undefined &&
      !normalizeFormSlug(data.slug)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid form URL.",
        },
        { status: 400 }
      );
    }

    // Update form.
    const form = await prisma.form.update({
      where: { id },

      data: data.action
        ? {
            deletedAt:
              data.action === "TRASH"
                ? new Date()
                : null,
          }
        : {
            ...(data.title !== undefined && {
              title: data.title,
            }),

            ...(data.slug !== undefined && {
              slug: normalizeFormSlug(data.slug),
            }),

            ...(data.description !== undefined && {
              description: data.description,
            }),

            ...(data.fields !== undefined && {
              fields: data.fields as Prisma.InputJsonValue,
            }),

            ...(data.settings !== undefined && {
              settings:
                data.settings === null
                  ? Prisma.JsonNull
                  : (data.settings as Prisma.InputJsonValue),
            }),

            ...(data.styles !== undefined && {
              styles:
                data.styles === null
                  ? Prisma.JsonNull
                  : (data.styles as Prisma.InputJsonValue),
            }),

            ...(data.status !== undefined && {
              status: data.status,
            }),
          },
    });

    return NextResponse.json({
      success: true,
      form,
    });
  } catch (error) {
    // Duplicate slug.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "That form URL is already in use.",
        },
        { status: 409 }
      );
    }

    // Form does not exist.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Form not found.",
        },
        { status: 404 }
      );
    }

    console.error("Update form failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update form.",
      },
      { status: 500 }
    );
  }
}
