import type { LeadGenerationSettings, ConnectionTypeOption } from "./types";

export const SETTINGS_KEY = "connect-lead-generation";
export const DEFAULT_LEAD_TITLE = "Submit Your Details";

export const DEFAULT_LEAD_GENERATION_SETTINGS: LeadGenerationSettings = {
  title: DEFAULT_LEAD_TITLE,
  description: "",
  submitLabel: "SUBMIT",
  successMessage: "Thank you. Your details have been submitted successfully.",
  thankYouUrl: "/thank_you",
  customerType: "3",
  connectionTypes: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeText(value: unknown, fallback: string, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}

export function normalizeConnectionTypes(value: unknown): ConnectionTypeOption[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const items: ConnectionTypeOption[] = [];
  for (const candidate of value) {
    if (!isRecord(candidate)) continue;
    const code = safeText(candidate.code, "", 50);
    const label = safeText(candidate.label, "", 120);
    const customerType = safeText(candidate.customerType, "3", 12);
    if (!code || !/^[a-zA-Z0-9_-]+$/.test(code) || !label || !/^\d{1,8}$/.test(customerType) || seen.has(code)) continue;
    seen.add(code);
    items.push({ code, label, customerType });
    if (items.length >= 200) break;
  }
  return items;
}

export function normalizeLeadGenerationSettings(value: unknown): LeadGenerationSettings {
  if (!isRecord(value)) return DEFAULT_LEAD_GENERATION_SETTINGS;
  const rawThankYouUrl = safeText(value.thankYouUrl, DEFAULT_LEAD_GENERATION_SETTINGS.thankYouUrl, 500);
  const thankYouUrl = rawThankYouUrl.startsWith("/") && !rawThankYouUrl.startsWith("//")
    ? rawThankYouUrl
    : DEFAULT_LEAD_GENERATION_SETTINGS.thankYouUrl;
  const customerType = safeText(value.customerType, "3", 12);

  return {
    title: safeText(value.title, DEFAULT_LEAD_GENERATION_SETTINGS.title, 160) || DEFAULT_LEAD_GENERATION_SETTINGS.title,
    description: safeText(value.description, "", 1000),
    submitLabel: safeText(value.submitLabel, "SUBMIT", 60) || "SUBMIT",
    successMessage: safeText(value.successMessage, DEFAULT_LEAD_GENERATION_SETTINGS.successMessage, 500) || DEFAULT_LEAD_GENERATION_SETTINGS.successMessage,
    thankYouUrl,
    customerType: /^\d{1,8}$/.test(customerType) ? customerType : "3",
    connectionTypes: normalizeConnectionTypes(value.connectionTypes),
  };
}
