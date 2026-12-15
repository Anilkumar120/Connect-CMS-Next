import type { GatewayCapability, PaymentGatewayCode } from "./types";

/**
 * Capability registry only. No provider is marked as checkout-ready until its
 * current official API, signature verification and callback flow are implemented.
 */
export const PAYMENT_GATEWAY_CAPABILITIES: readonly GatewayCapability[] = [
  { code: "RAZORPAY", displayName: "Razorpay", configurationAvailable: true, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Credentials can be stored securely; checkout is not wired." },
  { code: "BILLDESK", displayName: "BillDesk", configurationAvailable: true, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Requires the current BillDesk integration contract and callback signature verification." },
  { code: "CASHFREE", displayName: "Cashfree", configurationAvailable: true, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Credentials can be stored securely; checkout is not wired." },
  { code: "UPI_BANK", displayName: "UPI / Bank transfer", configurationAvailable: true, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Displays payment instructions only; it does not verify a payment." },
  { code: "BILLDESK_UPI", displayName: "BillDesk UPI", legacyName: "BillDesk UPI", configurationAvailable: false, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Legacy WordPress method; needs current merchant configuration and API contract." },
  { code: "PAYNIMO", displayName: "Paynimo / TechProcess", legacyName: "Paynimo", configurationAvailable: false, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Legacy WordPress method; old credentials must not be reused." },
  { code: "PAYTM", displayName: "Paytm", configurationAvailable: false, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Legacy WordPress method; requires current Paytm merchant API contract." },
  { code: "INTERNET_BANKING", displayName: "Internet Banking", configurationAvailable: false, checkoutAdapterImplemented: false, defaultEnabled: false, notes: "Legacy payment option; requires a provider-owned checkout adapter." },
] as const;

export function getPaymentGatewayCapability(code: string): GatewayCapability | undefined {
  return PAYMENT_GATEWAY_CAPABILITIES.find((gateway) => gateway.code === code.toUpperCase() as PaymentGatewayCode);
}
