
import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { put as putBlob, del as deleteBlob } from "@vercel/blob";

import { prisma } from "@/lib/prisma";
import { getFormFields } from "@/lib/forms";
import { sendFormSubmissionEmail } from "@/lib/forms/email-notifications";

type Context = {
  params: Promise<{ slug: string }>;
};

type UploadedFile = {
  fieldId: string;
  extension: string;
  bytes: Buffer;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;
const MAX_BODY_BYTES =
  MAX_FILE_SIZE * MAX_FILES + 1024 * 1024;

const RATE_WINDOW = 10 * 60 * 1000;
const RATE_LIMIT = 5;

const rateBuckets = new Map<
  string,
  { started: number; count: number }
>();

const STRUCTURAL_FIELDS = [
  "html",
  "divider",
  "section",
  "page-break",
  "recaptcha",
  "recaptcha_v3",
  "honeypot",
];

function isAllowedContent(bytes: Buffer): string | null {
  const pngEnd = Buffer.from([
    0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
  ]);

  // PNG
  if (
    bytes.length >= 45 &&
    bytes.subarray(0, 8).equals(
      Buffer.from([
        137, 80, 78, 71, 13, 10, 26, 10,
      ])
    ) &&
    bytes.subarray(-12).equals(pngEnd)
  ) {
    return "png";
  }

  // JPEG
  if (
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff &&
    bytes.subarray(-2).equals(
      Buffer.from([0xff, 0xd9])
    )
  ) {
    return "jpg";
  }

  // GIF
  if (
    bytes.length >= 14 &&
    ["GIF87a", "GIF89a"].includes(
      bytes.toString("ascii", 0, 6)
    ) &&
    bytes[bytes.length - 1] === 0x3b
  ) {
    return "gif";
  }

  // WEBP
  if (
    bytes.length >= 20 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP" &&
    bytes.readUInt32LE(4) + 8 === bytes.length
  ) {
    return "webp";
  }

  // PDF
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 5).toString("ascii") === "%PDF-" &&
    bytes
      .subarray(-1024)
      .toString("latin1")
      .includes("%%EOF")
  ) {
    return "pdf";
  }

  // CSV / text
  if (bytes.length > 0 && !bytes.includes(0)) {
    try {
      const decoder = new TextDecoder("utf-8", {
        fatal: true,
      });

      const decoded = decoder.decode(bytes);

      if (
        !decoded.trim() ||
        /[\u0001-\u0008\u000B\u000C\u000E-\u001F]/.test(
          decoded
        )
      ) {
        return null;
      }

      return "csv";
    } catch {
      return null;
    }
  }

  return null;
}

function checkRate(ip: string): boolean {
  const now = Date.now();

  if (rateBuckets.size > 10_000) {
    for (const [key, bucket] of rateBuckets) {
      if (now - bucket.started >= RATE_WINDOW) {
        rateBuckets.delete(key);
      }
    }
  }

  const key =
    rateBuckets.size >= 10_000 &&
    !rateBuckets.has(ip)
      ? "__overflow__"
      : ip;

  const previous = rateBuckets.get(key);

  if (
    !previous ||
    now - previous.started >= RATE_WINDOW
  ) {
    rateBuckets.set(key, {
      started: now,
      count: 1,
    });

    return true;
  }

  if (previous.count >= RATE_LIMIT) {
    return false;
  }

  previous.count += 1;
  return true;
}

function validateValue(
  type: string,
  value: unknown,
  options: string[] = [],
  allowMultiple = false,
): boolean {
  // Elementor Select can be configured to accept multiple values.
  if (type === "multi-select" || ((type === "dropdown" || type === "select") && allowMultiple)) {
    return (
      Array.isArray(value) &&
      value.every(
        (item) =>
          typeof item === "string" &&
          options.includes(item)
      )
    );
  }

  // Dropdown and radio
  if (
    ["dropdown", "select", "radio", "multiple-choice"].includes(type)
  ) {
    return (
      typeof value === "string" &&
      options.includes(value)
    );
  }

  // Checkbox with options is a multi-choice group; without options it is a single toggle.
  if (type === "checkbox") {
    if (options.length > 0) {
      return Array.isArray(value) && value.every((item) => typeof item === "string" && options.includes(item));
    }
    return typeof value === "boolean";
  }

  // Acceptance / consent is a required-or-optional boolean checkbox.
  if (["consent", "acceptance"].includes(type)) {
    return typeof value === "boolean";
  }

  // Number
  if (type === "number") {
    return (
      typeof value === "number" &&
      Number.isFinite(value)
    );
  }

  // Rating: 1 to 5
  if (type === "rating") {
    return (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 5
    );
  }

  // Scale: 1 to 10
  if (type === "scale") {
    return (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 10
    );
  }

  if (
    typeof value !== "string" ||
    value.length > 5000
  ) {
    return false;
  }

  // Email
  if (type === "email") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  // Telephone
  if (type === "telephone" || type === "tel") {
    return /^[+\d().\-\s]{3,32}$/.test(value);
  }

  // URL
  if (type === "url") {
    try {
      const parsed = new URL(value);

      return (
        parsed.protocol === "http:" ||
        parsed.protocol === "https:"
      );
    } catch {
      return false;
    }
  }

  // Date
  if (type === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const date = new Date(
      `${value}T00:00:00.000Z`
    );

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }

  // Time
  if (type === "time") {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  }

  // Date and time
  if (type === "datetime") {
    return (
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) &&
      !Number.isNaN(new Date(value).getTime())
    );
  }

  // Text, textarea/paragraph, name, address, hidden,
  // city, state, country, postal-code, signature and password.
  return true;
}

export async function POST(
  request: NextRequest,
  context: Context
) {
  const ip =
    request.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (!checkRate(ip)) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Too many submissions. Please try again later.",
      },
      { status: 429 }
    );
  }

  let writtenDirectory = "";
  const uploadedBlobUrls: string[] = [];

  try {
    const { slug } = await context.params;

    const form = await prisma.form.findFirst({
      where: {
        slug,
        status: "PUBLISHED",
        deletedAt: null,
      },
    });

    if (!form) {
      return NextResponse.json(
        {
          success: false,
          message: "This form is unavailable.",
        },
        { status: 404 }
      );
    }

    const fields = getFormFields(form.fields);

    if (
      !fields.length &&
      Array.isArray(form.fields) &&
      form.fields.length
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This form has invalid field configuration.",
        },
        { status: 500 }
      );
    }

    if (
      Number(request.headers.get("content-length") || 0) >
      MAX_BODY_BYTES
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Submission is too large.",
        },
        { status: 413 }
      );
    }

    const body = await request.formData();
    const formSettings = form.settings && typeof form.settings === "object" && !Array.isArray(form.settings)
      ? form.settings as Record<string, unknown>
      : {};
    const formAdvanced = formSettings.advanced && typeof formSettings.advanced === "object" && !Array.isArray(formSettings.advanced)
      ? formSettings.advanced as Record<string, unknown>
      : {};

    const recaptchaV2Field = fields.find((field) => field.type === "recaptcha");
    const recaptchaV3Field = fields.find((field) => field.type === "recaptcha_v3");
    const recaptchaV3Required = formAdvanced.recaptchaEnabled === true || Boolean(recaptchaV3Field);

    if (recaptchaV3Required) {
      const secret = process.env.RECAPTCHA_SECRET_KEY?.trim();
      const token = body.get("_recaptchaToken");
      if (!secret || typeof token !== "string" || !token.trim()) {
        return NextResponse.json(
          { success: false, message: "Spam protection is not configured correctly. Please contact the site administrator." },
          { status: 503 },
        );
      }
      try {
        const verification = await fetch("https://www.google.com/recaptcha/api/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ secret, response: token }),
          signal: AbortSignal.timeout(6000),
          cache: "no-store",
        });
        const result = await verification.json() as { success?: boolean; score?: number; action?: string };
        const minimumScoreRaw = Number(recaptchaV3Field?.minimumScore ?? formAdvanced.recaptchaMinimumScore ?? 0.5);
        const minimumScore = Number.isFinite(minimumScoreRaw) ? Math.max(0.1, Math.min(0.9, minimumScoreRaw)) : 0.5;
        if (!verification.ok || result.success !== true || result.action !== "connect_form_submit" || typeof result.score !== "number" || result.score < minimumScore) {
          return NextResponse.json(
            { success: false, message: "Spam protection could not verify this submission. Please try again." },
            { status: 400 },
          );
        }
      } catch (verificationError) {
        console.error("reCAPTCHA verification failed:", verificationError);
        return NextResponse.json(
          { success: false, message: "Spam protection is temporarily unavailable. Please try again." },
          { status: 503 },
        );
      }
    }

    // reCAPTCHA v2 checkbox verification. The secret key remains server-side.
    if (recaptchaV2Field) {
      const secret = process.env.RECAPTCHA_SECRET_KEY?.trim();
      const token = body.get("_recaptchaV2Token");
      if (!secret || typeof token !== "string" || !token.trim()) {
        return NextResponse.json(
          { success: false, message: "Please complete the reCAPTCHA check. The verification key is not configured." },
          { status: 400 },
        );
      }
      try {
        const verification = await fetch("https://www.google.com/recaptcha/api/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ secret, response: token }),
          signal: AbortSignal.timeout(6000),
          cache: "no-store",
        });
        const result = await verification.json() as { success?: boolean };
        if (!verification.ok || result.success !== true) {
          return NextResponse.json(
            { success: false, message: "reCAPTCHA verification failed. Please try again." },
            { status: 400 },
          );
        }
      } catch (verificationError) {
        console.error("reCAPTCHA v2 verification failed:", verificationError);
        return NextResponse.json(
          { success: false, message: "Spam protection is temporarily unavailable. Please try again." },
          { status: 503 },
        );
      }
    }

    // Honeypot anti-spam
    if (String(body.get("_website") || "").trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Submission not accepted.",
        },
        { status: 400 }
      );
    }

    const rawData = body.get("data");

    if (
      typeof rawData !== "string" ||
      rawData.length > 100_000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid form response.",
        },
        { status: 400 }
      );
    }

    let values: Record<string, unknown>;

    try {
      const parsed: unknown = JSON.parse(rawData);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        throw new Error("Invalid form data");
      }

      values = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid form response.",
        },
        { status: 400 }
      );
    }

    // Structural fields are not submission inputs.
    const dataFields = fields.filter(
      (field) =>
        !STRUCTURAL_FIELDS.includes(field.type)
    );

    const fieldIds = new Set(
      dataFields.map((field) => field.id)
    );

    // Reject unknown or structural field values.
    if (
      Object.keys(values).some(
        (key) => !fieldIds.has(key)
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Unexpected form field.",
        },
        { status: 400 }
      );
    }

    // Server-side field validation
    for (const field of dataFields) {
      const value = values[field.id];

      // Files are submitted separately through FormData.
      if (
        ["file", "image", "upload"].includes(field.type) &&
        value !== undefined
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `Invalid value for ${field.label}.`,
          },
          { status: 400 }
        );
      }

      const empty =
        value === undefined ||
        value === null ||
        value === "" ||
        (typeof value === "string" && !value.trim()) ||
        (Array.isArray(value) && value.length === 0);

      if (
        field.required &&
        !["file", "image", "upload"].includes(field.type) &&
        empty
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `${field.label} is required.`,
          },
          { status: 400 }
        );
      }

      if (
        field.required &&
        ["checkbox", "consent", "acceptance"].includes(field.type) &&
        (field.type === "checkbox" && (field.options ?? []).length > 0
          ? !Array.isArray(value) || value.length === 0
          : value !== true)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `${field.label} is required.`,
          },
          { status: 400 }
        );
      }

      if (
        field.type === "number" &&
        typeof value === "number" &&
        ((typeof field.min === "number" && value < field.min) || (typeof field.max === "number" && value > field.max))
      ) {
        return NextResponse.json(
          { success: false, message: `${field.label} must be between ${field.min ?? "the minimum"} and ${field.max ?? "the maximum"}.` },
          { status: 400 },
        );
      }

      if (
        value !== undefined &&
        value !== null &&
        value !== "" &&
        !validateValue(
          field.type,
          value,
          field.options ?? [],
          field.multiple === true,
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `Please check ${field.label}.`,
          },
          { status: 400 }
        );
      }

      if (
        typeof value === "string" &&
        value.length > 5000
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `${field.label} is too long.`,
          },
          { status: 400 }
        );
      }
    }

    // Process uploaded files
    const acceptedFiles: UploadedFile[] = [];

    for (const [key, entry] of body.entries()) {
      if (key === "data" || key === "_website" || key === "_recaptchaToken" || key === "_recaptchaV2Token") {
        continue;
      }

      if (!(entry instanceof File)) {
        return NextResponse.json(
          {
            success: false,
            message: "Unexpected form field.",
          },
          { status: 400 }
        );
      }

      if (entry.size === 0) {
        continue;
      }

      if (!key.startsWith("file:")) {
        return NextResponse.json(
          {
            success: false,
            message: "Unexpected file field.",
          },
          { status: 400 }
        );
      }

      const fieldId = key.slice(5);

      const field = dataFields.find(
        (candidate) => candidate.id === fieldId
      );

      if (
        !field ||
        !["file", "image", "upload"].includes(field.type)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Unexpected file field.",
          },
          { status: 400 }
        );
      }

      const configuredMaxFileSize = typeof field.maxFileSize === "number" && Number.isFinite(field.maxFileSize)
        ? Math.max(1, Math.min(10, field.maxFileSize))
        : 10;
      const fieldMaxBytes = Math.min(MAX_FILE_SIZE, configuredMaxFileSize * 1024 * 1024);
      if (field.multiple !== true && acceptedFiles.some((file) => file.fieldId === field.id)) {
        return NextResponse.json(
          { success: false, message: `${field.label} accepts one file only.` },
          { status: 400 },
        );
      }
      if (entry.size > fieldMaxBytes) {
        return NextResponse.json(
          {
            success: false,
            message: `${field.label} must be ${configuredMaxFileSize} MB or smaller.`,
          },
          { status: 400 }
        );
      }

      if (acceptedFiles.length >= MAX_FILES) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A maximum of 5 files may be uploaded.",
          },
          { status: 400 }
        );
      }

      const bytes = Buffer.from(
        await entry.arrayBuffer()
      );

      const extension = isAllowedContent(bytes);
      const allowedExtensions = typeof field.allowedFileTypes === "string"
        ? field.allowedFileTypes.split(/[;,\s]+/).map((value: string) => value.trim().toLowerCase().replace(/^\./, "")).filter(Boolean)
        : [];
      const extensionAllowed = !allowedExtensions.length || Boolean(extension && allowedExtensions.includes(extension));

      if (
        !extension ||
        !extensionAllowed ||
        (
          ["image"].includes(field.type) &&
          !["png", "jpg", "gif", "webp"].includes(extension)
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Only genuine image, PDF, and CSV files are accepted.",
          },
          { status: 400 }
        );
      }

      acceptedFiles.push({
        fieldId,
        extension,
        bytes,
      });
    }

    // Required upload validation
    for (const field of dataFields) {
      if (
        field.required &&
        ["file", "image", "upload"].includes(field.type) &&
        !acceptedFiles.some(
          (file) => file.fieldId === field.id
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `${field.label} is required.`,
          },
          { status: 400 }
        );
      }
    }

    const totalBytes = acceptedFiles.reduce(
      (sum, file) => sum + file.bytes.length,
      0
    );

    if (totalBytes > MAX_FILE_SIZE * MAX_FILES) {
      return NextResponse.json(
        {
          success: false,
          message: "Submission is too large.",
        },
        { status: 413 }
      );
    }

    // Save uploaded files
    const submissionId = randomUUID();

    const filesDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "forms",
      submissionId
    );

    const storedFiles: Array<{
      fieldId: string;
      name: string;
      url: string;
      size: number;
      storage: "blob" | "local";
      blobUrl?: string;
    }> = [];

    // Vercel's function filesystem is ephemeral. Store uploads in a private
    // Vercel Blob when deployed; keep the existing local path for development.
    const useBlobStorage = process.env.VERCEL === "1";

    if (acceptedFiles.length > 0) {
      if (useBlobStorage && !process.env.BLOB_READ_WRITE_TOKEN && !process.env.VERCEL_OIDC_TOKEN) {
        throw new Error("Form file uploads on Vercel require a configured Vercel Blob store (BLOB_READ_WRITE_TOKEN).");
      }
      if (!useBlobStorage) {
        await mkdir(filesDirectory, { recursive: true });
        writtenDirectory = filesDirectory;
      }

      const mimeByExtension: Record<string, string> = {
        png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp",
        pdf: "application/pdf", csv: "text/csv; charset=utf-8",
      };

      for (const file of acceptedFiles) {
        const name = `${randomUUID()}.${file.extension}`;
        const routeUrl = `/api/public/forms/files/${submissionId}/${name}`;
        if (useBlobStorage) {
          const blob = await putBlob(`forms/${submissionId}/${name}`, file.bytes, {
            access: "private",
            addRandomSuffix: false,
            contentType: mimeByExtension[file.extension] || "application/octet-stream",
          });
          uploadedBlobUrls.push(blob.url);
          storedFiles.push({
            fieldId: file.fieldId,
            name,
            url: routeUrl,
            size: file.bytes.length,
            storage: "blob",
            blobUrl: blob.url,
          });
        } else {
          await writeFile(path.join(filesDirectory, name), file.bytes, { flag: "wx" });
          storedFiles.push({
            fieldId: file.fieldId,
            name,
            url: routeUrl,
            size: file.bytes.length,
            storage: "local",
          });
        }
      }
    }

    // Save form values and file information.
    const persistedValues = { ...values };
    for (const field of dataFields) {
      if (field.type === "password" && Object.prototype.hasOwnProperty.call(persistedValues, field.id)) {
        // Accept password-type fields for form validation, but never persist raw credentials.
        persistedValues[field.id] = "[not stored for security]";
      }
    }

    const data = {
      ...persistedValues,
      _files: storedFiles,
    };

    const submission = await prisma.formSubmission.create({
      data: {
        id: submissionId,
        formId: form.id,
        data: data as Prisma.InputJsonValue,
      },
      select: {
        id: true,
      },
    });

    const settings =
      form.settings &&
      typeof form.settings === "object" &&
      !Array.isArray(form.settings)
        ? (form.settings as Record<string, unknown>)
        : {};

    const formMessages = settings.formMessages && typeof settings.formMessages === "object" && !Array.isArray(settings.formMessages)
      ? settings.formMessages as Record<string, unknown>
      : {};
    const successMessage =
      typeof formMessages.successMessage === "string" && formMessages.successMessage.trim()
        ? formMessages.successMessage
        : typeof settings.successMessage === "string" && settings.successMessage.trim()
          ? settings.successMessage
          : "Thank you. Your response has been received.";
    let responseMessage = successMessage;

    try {
      await sendFormSubmissionEmail({
        title: form.title,
        settings,
        fields: dataFields,
        values,
        files: storedFiles.map((file) => ({
          name: file.name,
          url: new URL(file.url, request.nextUrl.origin).toString(),
        })),
      });
    } catch (error) {
      console.error("Form submission saved, but email notification failed:", error);
      responseMessage =
        "Your response was received, but its email notification could not be sent. Please contact the site administrator.";
    }

    const redirectUrl = typeof formMessages.redirectUrl === "string" && formMessages.redirectUrl.trim()
      ? formMessages.redirectUrl.trim()
      : "";
    const safeRedirect = redirectUrl && /^(https?:\/\/|\/)/i.test(redirectUrl) && !/^\/\//.test(redirectUrl)
      ? redirectUrl
      : "";
    return NextResponse.json(
      {
        success: true,
        message: responseMessage,
        submissionId: submission.id,
        redirectUrl: safeRedirect,
      },
      { status: 201 }
    );
  } catch (error) {
    if (writtenDirectory) {
      await rm(writtenDirectory, {
        recursive: true,
        force: true,
      }).catch(() => undefined);
    }
    if (uploadedBlobUrls.length) {
      await deleteBlob(uploadedBlobUrls).catch((cleanupError) => {
        console.error("Unable to clean up failed form-upload blobs:", cleanupError);
      });
    }

    console.error("Form submission failed:", error);

    const message = error instanceof Error && error.message.includes("configured Vercel Blob store")
      ? "File uploads are not configured on this website. Please contact the site administrator."
      : "We could not save your response. Please try again.";
    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: message.startsWith("File uploads") ? 503 : 500 }
    );
  }
}
