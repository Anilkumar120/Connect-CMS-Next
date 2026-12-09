CREATE TABLE "BroadbandSubscriber" (
  "id" TEXT NOT NULL,
  "accountNumber" VARCHAR(80) NOT NULL,
  "customerName" VARCHAR(160) NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "phone" VARCHAR(32) NOT NULL,
  "address" TEXT NOT NULL,
  "planName" VARCHAR(160) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BroadbandSubscriber_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BroadbandSubscriber_accountNumber_key"
  ON "BroadbandSubscriber"("accountNumber");
CREATE INDEX "BroadbandSubscriber_phone_idx"
  ON "BroadbandSubscriber"("phone");
CREATE INDEX "BroadbandSubscriber_isActive_updatedAt_idx"
  ON "BroadbandSubscriber"("isActive", "updatedAt");

CREATE TABLE "BroadbandBill" (
  "id" TEXT NOT NULL,
  "subscriberId" TEXT NOT NULL,
  "invoiceNumber" VARCHAR(80) NOT NULL,
  "amount" DECIMAL(12, 2) NOT NULL,
  "dueDate" TIMESTAMP(3),
  "period" VARCHAR(80),
  "isCurrent" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BroadbandBill_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BroadbandBill_subscriberId_fkey"
    FOREIGN KEY ("subscriberId") REFERENCES "BroadbandSubscriber"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BroadbandBill_subscriberId_invoiceNumber_key"
  ON "BroadbandBill"("subscriberId", "invoiceNumber");
CREATE INDEX "BroadbandBill_subscriberId_isCurrent_idx"
  ON "BroadbandBill"("subscriberId", "isCurrent");
CREATE INDEX "BroadbandBill_dueDate_idx"
  ON "BroadbandBill"("dueDate");

CREATE TABLE "BillPaymentOtp" (
  "id" TEXT NOT NULL,
  "subscriberId" TEXT,
  "billId" TEXT,
  "accountHash" CHAR(64) NOT NULL,
  "requestIpHash" CHAR(64) NOT NULL,
  "tokenHash" CHAR(64),
  "expiresAt" TIMESTAMP(3),
  "consumedAt" TIMESTAMP(3),
  "failedAttempts" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BillPaymentOtp_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BillPaymentOtp_subscriberId_fkey"
    FOREIGN KEY ("subscriberId") REFERENCES "BroadbandSubscriber"("id")
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "BillPaymentOtp_billId_fkey"
    FOREIGN KEY ("billId") REFERENCES "BroadbandBill"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "BillPaymentOtp_accountHash_createdAt_idx"
  ON "BillPaymentOtp"("accountHash", "createdAt");
CREATE INDEX "BillPaymentOtp_requestIpHash_createdAt_idx"
  ON "BillPaymentOtp"("requestIpHash", "createdAt");
CREATE INDEX "BillPaymentOtp_subscriberId_idx"
  ON "BillPaymentOtp"("subscriberId");
CREATE INDEX "BillPaymentOtp_billId_idx"
  ON "BillPaymentOtp"("billId");
