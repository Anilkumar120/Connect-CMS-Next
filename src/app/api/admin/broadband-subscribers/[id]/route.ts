import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

import { isValidPhone, normalizePhone } from "@/lib/account-management";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { getCurrentUser } from "@/lib/auth/session";
import { billingDueDate, broadbandSubscriberInput } from "@/lib/broadband-subscribers";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

function isManager(role: string) {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export async function PATCH(request: NextRequest, context: Context) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;

  const actor = await getCurrentUser();
  if (!actor || !isManager(actor.role)) {
    return NextResponse.json({ success: false, message: "Forbidden." }, { status: actor ? 403 : 401 });
  }

  const parsed = broadbandSubscriberInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Check the subscriber, contact, and bill details." },
      { status: 400 },
    );
  }
  const data = parsed.data;
  const phone = normalizePhone(data.phone);
  if (!isValidPhone(phone)) {
    return NextResponse.json(
      { success: false, message: "Enter the registered phone number in international format, such as +14155550123." },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const subscriber = await prisma.$transaction(async (tx) => {
      const existing = await tx.broadbandSubscriber.findUnique({
        where: { id },
        include: { bills: { where: { isCurrent: true }, take: 1 } },
      });
      if (!existing) return null;

      await tx.broadbandSubscriber.update({
        where: { id },
        data: {
          accountNumber: data.accountNumber.toUpperCase(),
          customerName: data.customerName,
          email: data.email.toLowerCase(),
          phone,
          address: data.address,
          planName: data.planName,
          isActive: data.isActive,
        },
      });

      const billData = {
        invoiceNumber: data.invoiceNumber,
        amount: new Prisma.Decimal(data.amount),
        dueDate: billingDueDate(data.dueDate),
        period: data.period || null,
      };
      const currentBill = existing.bills[0];
      if (currentBill) {
        await tx.broadbandBill.update({ where: { id: currentBill.id }, data: billData });
      } else {
        await tx.broadbandBill.create({
          data: { subscriberId: id, ...billData, isCurrent: true },
        });
      }

      return tx.broadbandSubscriber.findUniqueOrThrow({
        where: { id },
        include: { bills: { where: { isCurrent: true }, take: 1 } },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (!subscriber) {
      return NextResponse.json({ success: false, message: "Subscriber not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true, subscriber });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { success: false, message: "That account number or invoice number already exists." },
        { status: 409 },
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return NextResponse.json(
        { success: false, message: "Subscriber records changed concurrently. Refresh and retry." },
        { status: 409 },
      );
    }
    console.error("Update broadband subscriber failed:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update broadband subscriber details." },
      { status: 500 },
    );
  }
}
