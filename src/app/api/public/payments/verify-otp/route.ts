import { timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { OtpDeliveryError } from "@/lib/auth/otp-delivery";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { getBillOtpPepper, hashBillOtp, maskEmail, maskPhone } from "@/lib/broadband-billing-otp";
import { prisma } from "@/lib/prisma";

const verifySchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
});

const invalidCodeResponse = () => NextResponse.json(
  { success: false, message: "The code is invalid or expired. Request a new one." },
  { status: 400 },
);

export async function POST(request: NextRequest) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;

  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Enter the 6-digit verification code." }, { status: 400 });
  }

  try {
    getBillOtpPepper();
    const otp = await prisma.billPaymentOtp.findUnique({ where: { id: parsed.data.challengeId } });
    const now = new Date();
    if (
      !otp ||
      !otp.tokenHash ||
      !otp.subscriberId ||
      !otp.billId ||
      otp.consumedAt ||
      !otp.expiresAt ||
      otp.expiresAt <= now ||
      otp.failedAttempts >= 5
    ) {
      return invalidCodeResponse();
    }
    const subscriberId = otp.subscriberId;
    const billId = otp.billId;

    const suppliedHash = Buffer.from(hashBillOtp(otp.id, parsed.data.code), "hex");
    const storedHash = Buffer.from(otp.tokenHash, "hex");
    if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) {
      await prisma.billPaymentOtp.updateMany({
        where: { id: otp.id, consumedAt: null, failedAttempts: { lt: 5 } },
        data: {
          failedAttempts: { increment: 1 },
          ...(otp.failedAttempts >= 4 ? { consumedAt: now } : {}),
        },
      });
      return invalidCodeResponse();
    }

    const result = await prisma.$transaction(async (tx) => {
      const consumed = await tx.billPaymentOtp.updateMany({
        where: {
          id: otp.id,
          tokenHash: otp.tokenHash,
          consumedAt: null,
          expiresAt: { gt: now },
          failedAttempts: { lt: 5 },
        },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) return null;

      const [subscriber, bill] = await Promise.all([
        tx.broadbandSubscriber.findFirst({ where: { id: subscriberId, isActive: true } }),
        tx.broadbandBill.findFirst({ where: { id: billId, subscriberId, isCurrent: true } }),
      ]);
      if (
        !subscriber ||
        !bill ||
        subscriber.updatedAt > otp.createdAt ||
        bill.updatedAt > otp.createdAt
      ) {
        return null;
      }

      return { subscriber, bill };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (!result) return invalidCodeResponse();

    return NextResponse.json({
      success: true,
      subscriber: {
        accountNumber: result.subscriber.accountNumber,
        customerName: result.subscriber.customerName,
        email: maskEmail(result.subscriber.email),
        phone: maskPhone(result.subscriber.phone),
        address: result.subscriber.address,
        planName: result.subscriber.planName,
      },
      bill: {
        invoiceNumber: result.bill.invoiceNumber,
        amount: result.bill.amount.toFixed(2),
        dueDate: result.bill.dueDate?.toISOString().slice(0, 10) ?? null,
        period: result.bill.period,
      },
      paymentEnabled: false,
      message: "Bill verified. Online payment is disabled because no payment gateway is connected.",
    });
  } catch (error) {
    if (error instanceof OtpDeliveryError) {
      return NextResponse.json({ success: false, message: error.message }, { status: 503 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return invalidCodeResponse();
    }
    console.error("Bill OTP verification failed:", error);
    return NextResponse.json({ success: false, message: "Unable to verify the bill code." }, { status: 500 });
  }
}
