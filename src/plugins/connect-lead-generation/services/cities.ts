const DEFAULT_CITY_LIST_URL = "http://202.164.33.182:8086/connectZoneService.asmx/getCityList";

function decodeXmlText(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_match, code: string) => String.fromCodePoint(parseInt(code, 16)));
}

function normalizeCity(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 100) : "";
}

function citiesFromJson(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const response = Array.isArray(record.Response) ? record.Response : Array.isArray(record.response) ? record.response : [];
  return response
    .map((item) => item && typeof item === "object"
      ? normalizeCity((item as Record<string, unknown>).CITY_NAME ?? (item as Record<string, unknown>).cityName ?? (item as Record<string, unknown>).city)
      : "")
    .filter(Boolean);
}

export async function loadLeadCities(): Promise<{ cities: string[]; error: string }> {
  const endpoint = process.env.CONNECT_LEAD_CITY_LIST_URL?.trim() || DEFAULT_CITY_LIST_URL;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("City service URL must use HTTP or HTTPS.");
    }
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json, application/xml, text/xml, text/plain" },
    });
    if (!response.ok) throw new Error(`City service returned HTTP ${response.status}.`);
    const raw = await response.text();
    let cities: string[] = [];
    const decoded = decodeXmlText(raw);
    try {
      cities = citiesFromJson(JSON.parse(decoded));
    } catch {
      const jsonMatch = decoded.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try { cities = citiesFromJson(JSON.parse(jsonMatch[0])); } catch { /* XML parsing below */ }
      }
    }
    if (!cities.length) {
      cities = [...decoded.matchAll(/<CITY_NAME(?:\s[^>]*)?>([\s\S]*?)<\/CITY_NAME>/gi)]
        .map((match) => normalizeCity(decodeXmlText(match[1])))
        .filter(Boolean);
    }
    const uniqueCities = [...new Set(cities)].sort((a, b) => a.localeCompare(b));
    if (!uniqueCities.length) throw new Error("City service did not return a readable city list.");
    return { cities: uniqueCities.slice(0, 2000), error: "" };
  } catch (error) {
    return {
      cities: [],
      error: error instanceof Error ? error.message : "City list is temporarily unavailable.",
    };
  }
}
