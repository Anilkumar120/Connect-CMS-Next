import { NextResponse } from "next/server";
import { getLeadGenerationSettings } from "@/plugins/connect-lead-generation/services/settings";
import { loadLeadCities } from "@/plugins/connect-lead-generation/services/cities";


export async function GET() {
  try {
    const [settings, cityResult] = await Promise.all([
      getLeadGenerationSettings(),
      loadLeadCities(),
    ]);
    return NextResponse.json({
      success: true,
      title: settings.title,
      description: settings.description,
      submitLabel: settings.submitLabel,
      connectionTypes: settings.connectionTypes,
      cities: cityResult.cities,
      cityError: cityResult.error,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Load lead-generation options failed:", error);
    return NextResponse.json({ success: false, message: "Unable to load connection form options." }, { status: 500 });
  }
}
