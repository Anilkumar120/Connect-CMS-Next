import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

import { isValidPhone, normalizePhone } from "@/lib/account-management";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { getCurrentUser } from "@/lib/auth/session";
import { billingDueDate, broadbandSubscriberInput } from "@/lib/broadband-subscribers";
import { prisma } from "@/lib/prisma";

function isManager(role: string) {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

function validationError() {
  return NextResponse.json(
    { success: false, message: "Check the subscriber, contact, and bill details." },
    { status: 400 },
  );
}

function handleError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json(
      { success: false, message: "That account number or invoice number already exists." },
      { status: 409 },
    );
  }
  console.error("Broadband subscriber request failed:", error);
  return NextResponse.json(
    { success: false, message: "Unable to save broadband subscriber details." },
    { status: 500 },
  );
}

export async function GET() {
  const actor = await getCurrentUser();
  if (!actor || !isManager(actor.role)) {
    return NextResponse.json({ success: false, message: "Forbidden." }, { status: actor ? 403 : 401 });
  }

  try {
    const subscribers = await prisma.broadbandSubscriber.findMany({
      include: {
        bills: {
          where: { isCurrent: true },
          orderBy: { updatedAt: "desc" },
          take: 1,
        },
      },
      orderBy: [{ updatedAt: "desc" }, { accountNumber: "asc" }],
    });
    return NextResponse.json({ success: true, subscribers });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: NextRequest) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;

  const actor = await getCurrentUser();
  if (!actor || !isManager(actor.role)) {
    return NextResponse.json({ success: false, message: "Forbidden." }, { status: actor ? 403 : 401 });
  }

  const parsed = broadbandSubscriberInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationError();
  const data = parsed.data;
  const phone = normalizePhone(data.phone);
  if (!isValidPhone(phone)) {
    return NextResponse.json(
      { success: false, message: "Enter the registered phone number in international format, such as +14155550123." },
      { status: 400 },
    );
  }

  try {
    const subscriber = await prisma.broadbandSubscriber.create({
      data: {
        accountNumber: data.accountNumber.toUpperCase(),
        customerName: data.customerName,
        email: data.email.toLowerCase(),
        phone,
        address: data.address,
        planName: data.planName,
        isActive: data.isActive,
        bills: {
          create: {
            invoiceNumber: data.invoiceNumber,
            amount: new Prisma.Decimal(data.amount),
            dueDate: billingDueDate(data.dueDate),
            period: data.period || null,
          },
        },
      },
      include: { bills: { where: { isCurrent: true }, take: 1 } },
    });
    return NextResponse.json({ success: true, subscriber }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
