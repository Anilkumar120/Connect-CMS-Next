import { NextRequest, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getPublishedBuilderDocumentForPath } from "@/lib/builder/public-layout";

function jsonError(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.isActive) {
    return jsonError("Unauthorized. Please log in again.", 401);
  }

  const pathname = request.nextUrl.searchParams.get("path");
  if (
    !pathname ||
    pathname.length > 500 ||
    !pathname.startsWith("/") ||
    pathname.startsWith("//") ||
    pathname.includes("\\")
  ) {
    return jsonError("A valid page path is required.");
  }

  try {
    const [header, footer] = await Promise.all([
      getPublishedBuilderDocumentForPath("header", pathname),
      getPublishedBuilderDocumentForPath("footer", pathname),
    ]);

    return NextResponse.json(
      { success: true, header, footer },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Builder shell preview lookup failed:", error);
    return jsonError("Unable to load the published Header/Footer preview.", 500);
  }
}
