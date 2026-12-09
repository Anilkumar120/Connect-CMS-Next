import { createHmac, randomInt, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { OtpDeliveryError, deliverOtp, getOtpDeliveryReadiness } from "@/lib/auth/otp-delivery";
import { normalizePhone } from "@/lib/account-management";
import { verifyRequestOrigin } from "@/lib/auth/request";
import { getBillOtpPepper, hashBillOtp, hashBillingValue } from "@/lib/broadband-billing-otp";
import { prisma } from "@/lib/prisma";

const lookupSchema = z.object({
  identifier: z.string().trim().min(3).max(80).refine((value) =>
    /^[A-Za-z0-9_-]+$/.test(value) || /^[+()\d\s.-]+$/.test(value),
  ),
});

export async function POST(request: NextRequest) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;

  const parsed = lookupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Enter a valid account or connection number." }, { status: 400 });
  }

  try {
    getOtpDeliveryReadiness("EMAIL");
    getOtpDeliveryReadiness("SMS");
    const pepper = getBillOtpPepper();
    const identifier = parsed.data.identifier.trim();
    const accountNumber = identifier.toUpperCase();
    const normalizedPhone = normalizePhone(identifier);
    const phoneMatch = normalizedPhone.startsWith("+")
      ? normalizedPhone
      : /^\d{10}$/.test(normalizedPhone)
        ? `+91${normalizedPhone}`
        : "";
    const phoneMatches = /^\+[1-9]\d{7,14}$/.test(phoneMatch) ? [{ phone: phoneMatch }] : [];
    const rateLimitKey = phoneMatches.length ? `phone:${phoneMatch}` : `account:${accountNumber}`;
    const accountHash = createHmac("sha256", pepper).update(`bill-lookup:${rateLimitKey}`).digest("hex");
    const sourceIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip")
      || "unknown";
    const requestIpHash = hashBillingValue(`bill-lookup-ip:${sourceIp}`);
    const windowStart = new Date(Date.now() - 60 * 60 * 1000);
    const challengeId = randomUUID();
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const now = new Date();
    const tokenHash = hashBillOtp(challengeId, code);

    const lookup = await prisma.$transaction(async (tx) => {
      const [accountRequests, ipRequests] = await Promise.all([
        tx.billPaymentOtp.count({ where: { accountHash, createdAt: { gte: windowStart } } }),
        tx.billPaymentOtp.count({ where: { requestIpHash, createdAt: { gte: windowStart } } }),
      ]);
      if (accountRequests >= 3 || ipRequests >= 10) throw new Error("BILL_LOOKUP_RATE_LIMIT");

      const matches = await tx.broadbandSubscriber.findMany({
        where: {
          isActive: true,
          bills: { some: { isCurrent: true } },
          OR: [{ accountNumber }, ...phoneMatches],
        },
        include: {
          bills: { where: { isCurrent: true }, orderBy: { updatedAt: "desc" }, take: 1 },
        },
        take: 2,
      });
      const subscriber = matches.length === 1 ? matches[0] : null;
      const bill = subscriber?.bills[0] ?? null;

      await tx.billPaymentOtp.updateMany({
        where: { accountHash, tokenHash: { not: null }, consumedAt: null },
        data: { consumedAt: now },
      });
      await tx.billPaymentOtp.create({
        data: {
          id: challengeId,
          subscriberId: bill ? subscriber?.id : null,
          billId: bill?.id ?? null,
          accountHash,
          requestIpHash,
          tokenHash: bill ? tokenHash : null,
          expiresAt: bill ? new Date(now.getTime() + 10 * 60 * 1000) : null,
          consumedAt: bill ? null : now,
        },
      });

      return bill && subscriber ? { email: subscriber.email, phone: subscriber.phone } : null;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (lookup) {
      try {
        await Promise.all([
          deliverOtp("EMAIL", lookup.email, code, "BILL_PAYMENT"),
          deliverOtp("SMS", lookup.phone, code, "BILL_PAYMENT"),
        ]);
      } catch (error) {
        await prisma.billPaymentOtp.updateMany({
          where: { id: challengeId, consumedAt: null },
          data: { consumedAt: new Date() },
        });
        if (error instanceof OtpDeliveryError) {
          return NextResponse.json({ success: false, message: error.message }, { status: error.status });
        }
        throw error;
      }
    }

    return NextResponse.json({
      success: true,
      challengeId,
      message: "If an active account with a current bill matches, a verification code has been sent to its registered email and phone.",
    });
  } catch (error) {
    if (error instanceof OtpDeliveryError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    if (
      (error instanceof Error && error.message === "BILL_LOOKUP_RATE_LIMIT") ||
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
    ) {
      return NextResponse.json({ success: false, message: "Too many lookup attempts. Please try again later." }, { status: 429 });
    }
    console.error("Broadband bill lookup failed:", error);
    return NextResponse.json({ success: false, message: "Unable to process bill lookup." }, { status: 500 });
  }
}
