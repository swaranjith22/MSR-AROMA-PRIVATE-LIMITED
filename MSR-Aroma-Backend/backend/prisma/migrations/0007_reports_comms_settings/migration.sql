-- AlterTable CompanySettings
ALTER TABLE "CompanySettings"
  ADD COLUMN "companyName" TEXT NOT NULL DEFAULT 'MSR AROMA PRIVATE LIMITED',
  ADD COLUMN "tradeName" TEXT NOT NULL DEFAULT 'MSR AROMA',
  ADD COLUMN "tagline" TEXT NOT NULL DEFAULT 'PURITY IS OUR PROMISE',
  ADD COLUMN "logoUrl" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "gstin" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "pan" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "address" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "city" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "state" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "pincode" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "phone" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "email" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "financialYear" TEXT NOT NULL DEFAULT 'FY 2026-27',
  ADD COLUMN "invoicePrefix" TEXT NOT NULL DEFAULT 'INV-',
  ADD COLUMN "nextInvoiceSequence" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "receiptPrefix" TEXT NOT NULL DEFAULT 'RCT-',
  ADD COLUMN "nextReceiptSequence" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "creditNotePrefix" TEXT NOT NULL DEFAULT 'CN-',
  ADD COLUMN "documentFooter" TEXT NOT NULL DEFAULT 'Thank you for your business.',
  ADD COLUMN "bankName" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "bankAccountName" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "bankAccountNumber" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "bankIfsc" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "bankBranch" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "defaultPaymentTermsDays" INTEGER NOT NULL DEFAULT 15;

ALTER TABLE "CompanySettings"
  ADD CONSTRAINT "CompanySettings_sequences_check"
  CHECK ("nextInvoiceSequence" >= 1 AND "nextReceiptSequence" >= 1 AND "defaultPaymentTermsDays" BETWEEN 0 AND 365);

-- CreateTable ApprovalPolicy
CREATE TABLE "ApprovalPolicy" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "policyLabel" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "required" BOOLEAN NOT NULL DEFAULT true,
  "thresholdPaise" BIGINT NOT NULL DEFAULT 0,
  "approverRole" TEXT NOT NULL DEFAULT 'ADMIN',
  "multiStage" BOOLEAN NOT NULL DEFAULT false,
  "updatedById" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ApprovalPolicy_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ApprovalPolicy_companyId_category_key" ON "ApprovalPolicy"("companyId", "category");
CREATE INDEX "ApprovalPolicy_companyId_required_idx" ON "ApprovalPolicy"("companyId", "required");

ALTER TABLE "ApprovalPolicy"
  ADD CONSTRAINT "ApprovalPolicy_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "ApprovalPolicy_threshold_nonnegative_check" CHECK ("thresholdPaise" >= 0 AND "version" >= 1);

-- CreateTable CommunicationTemplate
CREATE TABLE "CommunicationTemplate" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "channel" TEXT NOT NULL DEFAULT 'WHATSAPP',
  "category" TEXT NOT NULL,
  "subject" TEXT NOT NULL DEFAULT '',
  "body" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "CommunicationTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunicationTemplate_companyId_id_key" ON "CommunicationTemplate"("companyId", "id");
CREATE UNIQUE INDEX "CommunicationTemplate_companyId_category_name_key" ON "CommunicationTemplate"("companyId", "category", "name");
CREATE INDEX "CommunicationTemplate_companyId_active_idx" ON "CommunicationTemplate"("companyId", "active");

ALTER TABLE "CommunicationTemplate"
  ADD CONSTRAINT "CommunicationTemplate_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable CommunicationLog
CREATE TABLE "CommunicationLog" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "dealerId" TEXT NOT NULL,
  "templateId" TEXT,
  "channel" TEXT NOT NULL DEFAULT 'WHATSAPP',
  "category" TEXT NOT NULL,
  "recipientPhone" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "referenceType" TEXT,
  "referenceId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PREPARED',
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "CommunicationLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CommunicationLog_companyId_id_key" ON "CommunicationLog"("companyId", "id");
CREATE INDEX "CommunicationLog_companyId_dealerId_createdAt_idx" ON "CommunicationLog"("companyId", "dealerId", "createdAt");

ALTER TABLE "CommunicationLog"
  ADD CONSTRAINT "CommunicationLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "CommunicationLog_companyId_dealerId_fkey" FOREIGN KEY ("companyId", "dealerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "CommunicationLog_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "CommunicationTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enable RLS
ALTER TABLE "ApprovalPolicy" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApprovalPolicy" FORCE ROW LEVEL SECURITY;
CREATE POLICY "ApprovalPolicy_company_isolation" ON "ApprovalPolicy"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "CommunicationTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CommunicationTemplate" FORCE ROW LEVEL SECURITY;
CREATE POLICY "CommunicationTemplate_company_isolation" ON "CommunicationTemplate"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "CommunicationLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CommunicationLog" FORCE ROW LEVEL SECURITY;
CREATE POLICY "CommunicationLog_company_isolation" ON "CommunicationLog"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'msr_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON "ApprovalPolicy", "CommunicationTemplate", "CommunicationLog" TO msr_app;
  END IF;
END $$;
