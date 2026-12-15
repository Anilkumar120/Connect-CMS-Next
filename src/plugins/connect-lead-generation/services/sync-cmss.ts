import type { LeadGenerationSettings, ConnectionTypeOption } from "../types";

type LeadForSync = {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  city: string;
  connectionType: string;
  pageId: string;
  referer: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
};

export async function syncLeadToCmss(
  lead: LeadForSync,
  connectionType: ConnectionTypeOption,
  settings: LeadGenerationSettings,
) {
  const endpoint = process.env.CONNECT_LEAD_SUBMIT_URL?.trim();
  if (!endpoint) {
    return { status: "NOT_CONFIGURED" as const, message: "CMSS lead endpoint is not configured.", responseCode: null };
  }

  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return { status: "FAILED" as const, message: "CMSS lead endpoint URL is invalid.", responseCode: null };
  }
  // The legacy endpoint receives customer personal information in its query string.
  // Require HTTPS so names, phone numbers and email addresses are not sent in clear text.
  if (url.protocol !== "https:") {
    return { status: "FAILED" as const, message: "CMSS lead endpoint must use HTTPS.", responseCode: null };
  }

  const customerType = connectionType.customerType || settings.customerType;
  const fromPage = customerType === "2" ? "retail" : "enterprise";
  const dateParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const datePart = (type: string) => dateParts.find((part) => part.type === type)?.value || "";
  const createdDate = `${datePart("year")}-${datePart("month")}-${datePart("day")}`;
  const params: Record<string, string> = {
    CONNECTION_ID: String(lead.id),
    NAME: lead.name,
    MOBLIE_NUMBER: lead.mobile,
    EMAIL_ID: lead.email || "",
    CITY_NAME: lead.city,
    CONNECTION_TYPE: lead.connectionType,
    REFERER: lead.referer || "notlinked",
    CREATED_DATE: createdDate,
    FROM_PAGE: fromPage,
    UTM_SOURCE: lead.utmSource || "",
    UTM_MEDIUM: lead.utmMedium || "",
    UTM_CAMPAIGN: lead.utmCampaign || "",
    CUSTOMER_TYPE: customerType,
  };

  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  try {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: { Accept: "application/json, application/xml, text/xml, text/plain" },
    });
    if (!response.ok) {
      return { status: "FAILED" as const, message: `CMSS returned HTTP ${response.status}.`, responseCode: response.status };
    }
    // Do not persist or log the raw provider response because it can contain customer data.
    await response.body?.cancel().catch(() => undefined);
    return { status: "SENT" as const, message: "Lead was forwarded to CMSS.", responseCode: response.status };
  } catch {
    return { status: "FAILED" as const, message: "Unable to reach CMSS lead service.", responseCode: null };
  }
}
