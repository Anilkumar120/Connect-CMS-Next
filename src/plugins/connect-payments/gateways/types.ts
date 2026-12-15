export type PaymentGatewayCode =
  | "RAZORPAY"
  | "BILLDESK"
  | "CASHFREE"
  | "UPI_BANK"
  | "BILLDESK_UPI"
  | "PAYNIMO"
  | "PAYTM"
  | "INTERNET_BANKING";

export type GatewayCapability = {
  code: PaymentGatewayCode;
  displayName: string;
  legacyName?: string;
  configurationAvailable: boolean;
  checkoutAdapterImplemented: boolean;
  defaultEnabled: boolean;
  notes: string;
};

export type PaymentCheckoutInput = {
  transactionNumber: string;
  amount: string;
  currency: "INR";
  customerName: string;
  accountNumber: string;
  email?: string;
  phone?: string;
  returnUrl: string;
};

export type PaymentCheckoutResult =
  | { status: "REDIRECT"; redirectUrl: string; providerTransactionId?: string }
  | { status: "PENDING"; providerTransactionId?: string; message?: string };

export interface PaymentGatewayAdapter {
  readonly code: PaymentGatewayCode;
  createCheckout(input: PaymentCheckoutInput): Promise<PaymentCheckoutResult>;
  verifyCallback(request: Request): Promise<{ verified: boolean; providerTransactionId?: string; providerStatus?: string }>;
}
