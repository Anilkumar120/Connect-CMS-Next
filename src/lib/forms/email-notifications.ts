import nodemailer from "nodemailer";

import type { FormField } from "@/lib/forms";

type EmailNotifications = {
  enabled: boolean;
  fromEmail: string;
  toMode: "static" | "dynamic";
  toEmails: string;
  toFieldId: string;
  ccMode: "static" | "dynamic";
  ccEmails: string;
  ccFieldId: string;
  replyToFieldId: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function readEmailSettings(value: unknown): EmailNotifications | null {
  if (!isRecord(value) || !isRecord(value.notifications)) return null;
  const raw = value.notifications;
  if (raw.enabled !== true) return null;

  return {
    enabled: true,
    fromEmail: typeof raw.fromEmail === "string" ? raw.fromEmail.trim() : "",
    toMode: raw.toMode === "dynamic" ? "dynamic" : "static",
    toEmails: typeof raw.toEmails === "string" ? raw.toEmails : "",
    toFieldId: typeof raw.toFieldId === "string" ? raw.toFieldId : "",
    ccMode: raw.ccMode === "dynamic" ? "dynamic" : "static",
    ccEmails: typeof raw.ccEmails === "string" ? raw.ccEmails : "",
    ccFieldId: typeof raw.ccFieldId === "string" ? raw.ccFieldId : "",
    replyToFieldId: typeof raw.replyToFieldId === "string" ? raw.replyToFieldId : "",
  };
}

function parseStaticRecipients(value: string) {
  return value
    .split(/[;,]/)
    .map((address) => address.trim().toLowerCase())
    .filter(Boolean);
}

function dynamicRecipient(
  fieldId: string,
  fields: FormField[],
  values: Record<string, unknown>,
) {
  if (!fieldId) return [];
  const field = fields.find((candidate) => candidate.id === fieldId && candidate.type === "email");
  if (!field) throw new Error("An email notification setting references an invalid email field.");
  const value = values[fieldId];
  if (value === undefined || value === null || value === "") return [];
  if (typeof value !== "string" || !isEmail(value.trim())) {
    throw new Error("A visitor email address for a notification is invalid.");
  }
  return [value.trim().toLowerCase()];
}

function formatValue(value: unknown) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return "(empty)";
  return String(value);
}

export async function sendFormSubmissionEmail({
  title,
  settings,
  fields,
  values,
  files,
}: {
  title: string;
  settings: unknown;
  fields: FormField[];
  values: Record<string, unknown>;
  files: Array<{ name: string; url: string }>;
}) {
  const notification = readEmailSettings(settings);
  if (!notification) return;

  const fromEmail = notification.fromEmail || process.env.FORM_SMTP_FROM || "";
  if (!isEmail(fromEmail)) {
    throw new Error("Set a valid verified sender in the form settings or FORM_SMTP_FROM.");
  }

  const to = notification.toMode === "static"
    ? parseStaticRecipients(notification.toEmails)
    : dynamicRecipient(notification.toFieldId, fields, values);
  const cc = notification.ccMode === "static"
    ? parseStaticRecipients(notification.ccEmails)
    : dynamicRecipient(notification.ccFieldId, fields, values);
  const recipients = [...new Set([...to, ...cc])];

  if (!recipients.length || recipients.length > 20 || recipients.some((address) => !isEmail(address))) {
    throw new Error("Configure valid To or CC recipients for form notifications.");
  }

  let replyTo: string | undefined;
  if (notification.replyToFieldId) {
    const replyToAddress = dynamicRecipient(notification.replyToFieldId, fields, values)[0];
    if (replyToAddress) replyTo = replyToAddress;
  }

  const host = process.env.FORM_SMTP_HOST?.trim();
  const port = Number(process.env.FORM_SMTP_PORT || "587");
  const username = process.env.FORM_SMTP_USER;
  const password = process.env.FORM_SMTP_PASSWORD;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Configure FORM_SMTP_HOST and a valid FORM_SMTP_PORT to send form notifications.");
  }
  if (Boolean(username) !== Boolean(password)) {
    throw new Error("Configure both FORM_SMTP_USER and FORM_SMTP_PASSWORD, or neither for a trusted relay.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.FORM_SMTP_SECURE === "true" || port === 465,
    ...(username && password ? { auth: { user: username, pass: password } } : {}),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  const bodyLines = [
    `New submission for ${title.replace(/[\r\n]/g, " ").slice(0, 200)}`,
    "",
    ...fields
      .filter((field) => !["html", "divider", "section", "page-break", "hidden"].includes(field.type))
      .map((field) => `${field.label}: ${field.type === "password" ? "[redacted]" : formatValue(values[field.id])}`),
    ...(files.length
      ? ["", "Uploaded files:", ...files.map((file) => `${file.name}: ${file.url}`)]
      : []),
  ];

  await transporter.sendMail({
    from: { name: "Connect Broadband Forms", address: fromEmail },
    to,
    ...(cc.length ? { cc } : {}),
    ...(replyTo ? { replyTo } : {}),
    subject: `New form submission: ${title.replace(/[\r\n]/g, " ").slice(0, 150)}`,
    text: bodyLines.join("\n"),
  });
}
