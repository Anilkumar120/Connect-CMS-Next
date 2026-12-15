CREATE TABLE "LeadGenerationLead" (
  "id" SERIAL NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "mobile" VARCHAR(16) NOT NULL,
  "email" VARCHAR(254),
  "city" VARCHAR(120) NOT NULL,
  "customerType" VARCHAR(20) NOT NULL,
  "connectionType" VARCHAR(80) NOT NULL,
  "pageId" VARCHAR(100) NOT NULL DEFAULT 'new',
  "referer" VARCHAR(1000),
  "utmSource" VARCHAR(255),
  "utmMedium" VARCHAR(255),
  "utmCampaign" VARCHAR(255),
  "status" VARCHAR(24) NOT NULL DEFAULT 'NEW',
  "integrationStatus" VARCHAR(32) NOT NULL DEFAULT 'NOT_CONFIGURED',
  "integrationMessage" VARCHAR(500),
  "integrationResponseCode" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LeadGenerationLead_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "LeadGenerationLead_createdAt_idx" ON "LeadGenerationLead"("createdAt");
CREATE INDEX "LeadGenerationLead_mobile_createdAt_idx" ON "LeadGenerationLead"("mobile", "createdAt");
CREATE INDEX "LeadGenerationLead_status_createdAt_idx" ON "LeadGenerationLead"("status", "createdAt");
CREATE INDEX "LeadGenerationLead_integrationStatus_createdAt_idx" ON "LeadGenerationLead"("integrationStatus", "createdAt");
