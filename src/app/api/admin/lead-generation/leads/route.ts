import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "ADMIN", "EDITOR"].includes(user.role)) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }
  const status = request.nextUrl.searchParams.get("status") || "";
  const allowedStatuses = ["NEW", "CONTACTED", "CONVERTED", "CLOSED", "SPAM"];
  if (status && !allowedStatuses.includes(status)) {
    return NextResponse.json({ success: false, message: "Invalid lead status." }, { status: 400 });
  }
  try {
    const leads = await prisma.leadGenerationLead.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      take: 1000,
    });
    return NextResponse.json({ success: true, leads });
  } catch (error) {
    console.error("Load Lead Generation leads failed:", error);
    return NextResponse.json({ success: false, message: "Unable to load leads." }, { status: 500 });
  }
}
