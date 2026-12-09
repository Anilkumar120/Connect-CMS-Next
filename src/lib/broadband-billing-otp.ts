import { createHmac } from "node:crypto";

import { OtpDeliveryError } from "@/lib/auth/otp-delivery";

export function getBillOtpPepper() {
  const secret = process.env.PASSWORD_RESET_SECRET;
  if (!secret || secret.length < 32) {
    throw new OtpDeliveryError("PASSWORD_RESET_SECRET must be configured with at least 32 characters.", 503);
  }
  return secret;
}

export function hashBillingValue(value: string) {
  return createHmac("sha256", getBillOtpPepper()).update(value).digest("hex");
}

export function hashBillOtp(challengeId: string, code: string) {
  return hashBillingValue(`BILL_PAYMENT:${challengeId}:${code}`);
}

export function maskEmail(email: string) {
  const [local = "", domain = ""] = email.split("@");
  return `${local.length > 1 ? `${local.slice(0, 1)}***` : "*"}@${domain}`;
}

export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const prefix = phone.startsWith("+") ? "+" : "";
  return `${prefix}${"*".repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}
