-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'PENDING_DISCOUNT_APPROVAL', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'VOIDED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'AWAITING_CLEARANCE', 'REJECTED', 'BOUNCED', 'REVERSED');

-- CreateEnum
CREATE TYPE "ReturnStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "LedgerEntryKind" AS ENUM ('OPENING_BALANCE', 'INVOICE', 'PAYMENT', 'SALES_RETURN', 'REVERSAL');

-- CreateEnum
CREATE TYPE "StockMovementKind" AS ENUM ('OPENING', 'INWARD', 'OUTWARD', 'RETURN', 'ADJUSTMENT', 'DAMAGED');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "EmployeeProfile" ADD COLUMN     "monthlyTargetPaise" BIGINT NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "CompanySettings" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "defaultGstRateBasisPoints" INTEGER NOT NULL DEFAULT 0,
    "maxDiscountBasisPoints" INTEGER NOT NULL DEFAULT 0,
    "defaultWarehouseId" TEXT,
    "updatedById" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanySettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Warehouse" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Warehouse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockBalance" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "skuId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "batchNo" TEXT NOT NULL DEFAULT '',
    "expiryDate" DATE,
    "quantity" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockBalance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "skuId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "batchNo" TEXT NOT NULL DEFAULT '',
    "expiryDate" DATE,
    "kind" "StockMovementKind" NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,
    "referenceType" TEXT NOT NULL,
    "referenceId" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "note" TEXT NOT NULL DEFAULT '',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "dealerId" TEXT NOT NULL,
    "warehouseId" TEXT,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "taxablePaise" BIGINT NOT NULL DEFAULT 0,
    "discountPaise" BIGINT NOT NULL DEFAULT 0,
    "gstPaise" BIGINT NOT NULL DEFAULT 0,
    "totalPaise" BIGINT NOT NULL DEFAULT 0,
    "idempotencyKey" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "discountApprovedById" TEXT,
    "discountApprovedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoiceItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "skuId" TEXT NOT NULL,
    "lineNumber" INTEGER NOT NULL,
    "descriptionSnapshot" TEXT NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,
    "unitPricePaise" BIGINT NOT NULL,
    "discountBasisPoints" INTEGER NOT NULL DEFAULT 0,
    "discountPaise" BIGINT NOT NULL,
    "taxablePaise" BIGINT NOT NULL,
    "gstRateBasisPoints" INTEGER NOT NULL DEFAULT 0,
    "gstPaise" BIGINT NOT NULL,
    "totalPaise" BIGINT NOT NULL,
    "hsnSnapshot" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvoiceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "receiptNumber" TEXT NOT NULL,
    "dealerId" TEXT NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "amountPaise" BIGINT NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "reference" TEXT NOT NULL DEFAULT '',
    "idempotencyKey" TEXT,
    "collectedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentAllocation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amountPaise" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesReturn" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "creditNoteNumber" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "dealerId" TEXT NOT NULL,
    "status" "ReturnStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "reason" TEXT NOT NULL,
    "totalPaise" BIGINT NOT NULL DEFAULT 0,
    "idempotencyKey" TEXT,
    "createdById" TEXT NOT NULL,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesReturn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesReturnItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "returnId" TEXT NOT NULL,
    "skuId" TEXT NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,
    "creditPaise" BIGINT NOT NULL,
    "restock" BOOLEAN NOT NULL DEFAULT true,
    "batchNo" TEXT NOT NULL DEFAULT '',
    "expiryDate" DATE,

    CONSTRAINT "SalesReturnItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerLedgerEntry" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "dealerId" TEXT NOT NULL,
    "kind" "LedgerEntryKind" NOT NULL,
    "debitPaise" BIGINT NOT NULL DEFAULT 0,
    "creditPaise" BIGINT NOT NULL DEFAULT 0,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "reversalOfId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprovalRequest" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "requestedById" TEXT NOT NULL,
    "decidedById" TEXT,
    "decisionReason" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "ApprovalRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompanySettings_companyId_key" ON "CompanySettings"("companyId");

-- CreateIndex
CREATE INDEX "CompanySettings_companyId_updatedAt_idx" ON "CompanySettings"("companyId", "updatedAt");

-- CreateIndex
CREATE INDEX "Warehouse_companyId_active_name_idx" ON "Warehouse"("companyId", "active", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Warehouse_companyId_id_key" ON "Warehouse"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Warehouse_companyId_code_key" ON "Warehouse"("companyId", "code");

-- CreateIndex
CREATE INDEX "StockBalance_companyId_warehouseId_skuId_expiryDate_idx" ON "StockBalance"("companyId", "warehouseId", "skuId", "expiryDate");

-- CreateIndex
CREATE UNIQUE INDEX "StockBalance_companyId_id_key" ON "StockBalance"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StockBalance_companyId_skuId_warehouseId_batchNo_key" ON "StockBalance"("companyId", "skuId", "warehouseId", "batchNo");

-- CreateIndex
CREATE INDEX "StockMovement_companyId_skuId_warehouseId_createdAt_idx" ON "StockMovement"("companyId", "skuId", "warehouseId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_companyId_referenceType_referenceId_idx" ON "StockMovement"("companyId", "referenceType", "referenceId");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_companyId_id_key" ON "StockMovement"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_companyId_idempotencyKey_key" ON "StockMovement"("companyId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "Invoice_companyId_dealerId_status_createdAt_idx" ON "Invoice"("companyId", "dealerId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_companyId_id_key" ON "Invoice"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_companyId_invoiceNumber_key" ON "Invoice"("companyId", "invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_companyId_idempotencyKey_key" ON "Invoice"("companyId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "InvoiceItem_companyId_skuId_invoiceId_idx" ON "InvoiceItem"("companyId", "skuId", "invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "InvoiceItem_companyId_id_key" ON "InvoiceItem"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "InvoiceItem_companyId_invoiceId_lineNumber_key" ON "InvoiceItem"("companyId", "invoiceId", "lineNumber");

-- CreateIndex
CREATE INDEX "Payment_companyId_dealerId_status_collectedAt_idx" ON "Payment"("companyId", "dealerId", "status", "collectedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_companyId_id_key" ON "Payment"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_companyId_receiptNumber_key" ON "Payment"("companyId", "receiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_companyId_idempotencyKey_key" ON "Payment"("companyId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "PaymentAllocation_companyId_invoiceId_idx" ON "PaymentAllocation"("companyId", "invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAllocation_companyId_id_key" ON "PaymentAllocation"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAllocation_companyId_paymentId_invoiceId_key" ON "PaymentAllocation"("companyId", "paymentId", "invoiceId");

-- CreateIndex
CREATE INDEX "SalesReturn_companyId_dealerId_status_createdAt_idx" ON "SalesReturn"("companyId", "dealerId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SalesReturn_companyId_id_key" ON "SalesReturn"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SalesReturn_companyId_creditNoteNumber_key" ON "SalesReturn"("companyId", "creditNoteNumber");

-- CreateIndex
CREATE UNIQUE INDEX "SalesReturn_companyId_idempotencyKey_key" ON "SalesReturn"("companyId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "SalesReturnItem_companyId_returnId_idx" ON "SalesReturnItem"("companyId", "returnId");

-- CreateIndex
CREATE UNIQUE INDEX "SalesReturnItem_companyId_id_key" ON "SalesReturnItem"("companyId", "id");

-- CreateIndex
CREATE INDEX "CustomerLedgerEntry_companyId_dealerId_createdAt_idx" ON "CustomerLedgerEntry"("companyId", "dealerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerLedgerEntry_companyId_id_key" ON "CustomerLedgerEntry"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerLedgerEntry_companyId_idempotencyKey_key" ON "CustomerLedgerEntry"("companyId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerLedgerEntry_companyId_sourceType_sourceId_kind_key" ON "CustomerLedgerEntry"("companyId", "sourceType", "sourceId", "kind");

-- CreateIndex
CREATE INDEX "ApprovalRequest_companyId_status_requestedAt_idx" ON "ApprovalRequest"("companyId", "status", "requestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ApprovalRequest_companyId_id_key" ON "ApprovalRequest"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ApprovalRequest_companyId_entityType_entityId_stage_key" ON "ApprovalRequest"("companyId", "entityType", "entityId", "stage");

-- AddForeignKey
ALTER TABLE "CompanySettings" ADD CONSTRAINT "CompanySettings_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Warehouse" ADD CONSTRAINT "Warehouse_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_companyId_skuId_fkey" FOREIGN KEY ("companyId", "skuId") REFERENCES "SKU"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_companyId_warehouseId_fkey" FOREIGN KEY ("companyId", "warehouseId") REFERENCES "Warehouse"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_companyId_skuId_fkey" FOREIGN KEY ("companyId", "skuId") REFERENCES "SKU"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_companyId_warehouseId_fkey" FOREIGN KEY ("companyId", "warehouseId") REFERENCES "Warehouse"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_companyId_dealerId_fkey" FOREIGN KEY ("companyId", "dealerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_companyId_invoiceId_fkey" FOREIGN KEY ("companyId", "invoiceId") REFERENCES "Invoice"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_companyId_skuId_fkey" FOREIGN KEY ("companyId", "skuId") REFERENCES "SKU"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_companyId_dealerId_fkey" FOREIGN KEY ("companyId", "dealerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentAllocation" ADD CONSTRAINT "PaymentAllocation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentAllocation" ADD CONSTRAINT "PaymentAllocation_companyId_paymentId_fkey" FOREIGN KEY ("companyId", "paymentId") REFERENCES "Payment"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentAllocation" ADD CONSTRAINT "PaymentAllocation_companyId_invoiceId_fkey" FOREIGN KEY ("companyId", "invoiceId") REFERENCES "Invoice"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesReturn" ADD CONSTRAINT "SalesReturn_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesReturn" ADD CONSTRAINT "SalesReturn_companyId_invoiceId_fkey" FOREIGN KEY ("companyId", "invoiceId") REFERENCES "Invoice"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesReturn" ADD CONSTRAINT "SalesReturn_companyId_dealerId_fkey" FOREIGN KEY ("companyId", "dealerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesReturnItem" ADD CONSTRAINT "SalesReturnItem_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesReturnItem" ADD CONSTRAINT "SalesReturnItem_companyId_returnId_fkey" FOREIGN KEY ("companyId", "returnId") REFERENCES "SalesReturn"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesReturnItem" ADD CONSTRAINT "SalesReturnItem_companyId_skuId_fkey" FOREIGN KEY ("companyId", "skuId") REFERENCES "SKU"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerLedgerEntry" ADD CONSTRAINT "CustomerLedgerEntry_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerLedgerEntry" ADD CONSTRAINT "CustomerLedgerEntry_companyId_dealerId_fkey" FOREIGN KEY ("companyId", "dealerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRequest" ADD CONSTRAINT "ApprovalRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CompanySettings"
  ADD CONSTRAINT "CompanySettings_tax_rate_range_check" CHECK ("defaultGstRateBasisPoints" BETWEEN 0 AND 10000),
  ADD CONSTRAINT "CompanySettings_discount_range_check" CHECK ("maxDiscountBasisPoints" BETWEEN 0 AND 10000),
  ADD CONSTRAINT "CompanySettings_version_positive_check" CHECK ("version" > 0);

ALTER TABLE "Warehouse"
  ADD CONSTRAINT "Warehouse_version_positive_check" CHECK ("version" > 0);

ALTER TABLE "StockBalance"
  ADD CONSTRAINT "StockBalance_quantity_nonnegative_check" CHECK ("quantity" >= 0),
  ADD CONSTRAINT "StockBalance_version_positive_check" CHECK ("version" > 0);

ALTER TABLE "StockMovement"
  ADD CONSTRAINT "StockMovement_quantity_positive_check" CHECK ("quantity" > 0);

ALTER TABLE "Invoice"
  ADD CONSTRAINT "Invoice_amounts_nonnegative_check" CHECK ("taxablePaise" >= 0 AND "discountPaise" >= 0 AND "gstPaise" >= 0 AND "totalPaise" >= 0),
  ADD CONSTRAINT "Invoice_version_positive_check" CHECK ("version" > 0),
  ADD CONSTRAINT "Invoice_approval_metadata_check" CHECK (("approvedAt" IS NULL) = ("approvedById" IS NULL));

ALTER TABLE "InvoiceItem"
  ADD CONSTRAINT "InvoiceItem_values_valid_check" CHECK (
    "quantity" > 0 AND "unitPricePaise" >= 0 AND
    "discountBasisPoints" BETWEEN 0 AND 10000 AND "discountPaise" >= 0 AND
    "taxablePaise" >= 0 AND "gstRateBasisPoints" BETWEEN 0 AND 10000 AND
    "gstPaise" >= 0 AND "totalPaise" = "taxablePaise" + "gstPaise"
  );

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_amount_positive_check" CHECK ("amountPaise" > 0),
  ADD CONSTRAINT "Payment_version_positive_check" CHECK ("version" > 0),
  ADD CONSTRAINT "Payment_approval_metadata_check" CHECK (("approvedAt" IS NULL) = ("approvedById" IS NULL));

ALTER TABLE "PaymentAllocation"
  ADD CONSTRAINT "PaymentAllocation_amount_positive_check" CHECK ("amountPaise" > 0);

ALTER TABLE "SalesReturn"
  ADD CONSTRAINT "SalesReturn_total_nonnegative_check" CHECK ("totalPaise" >= 0),
  ADD CONSTRAINT "SalesReturn_version_positive_check" CHECK ("version" > 0),
  ADD CONSTRAINT "SalesReturn_approval_metadata_check" CHECK (("approvedAt" IS NULL) = ("approvedById" IS NULL));

ALTER TABLE "SalesReturnItem"
  ADD CONSTRAINT "SalesReturnItem_values_valid_check" CHECK ("quantity" > 0 AND "creditPaise" >= 0);

ALTER TABLE "CustomerLedgerEntry"
  ADD CONSTRAINT "CustomerLedgerEntry_one_sided_amount_check" CHECK (
    ("debitPaise" > 0 AND "creditPaise" = 0) OR
    ("creditPaise" > 0 AND "debitPaise" = 0)
  );

ALTER TABLE "ApprovalRequest"
  ADD CONSTRAINT "ApprovalRequest_decision_metadata_check" CHECK (
    ("status" = 'PENDING' AND "decidedAt" IS NULL AND "decidedById" IS NULL) OR
    ("status" <> 'PENDING' AND "decidedAt" IS NOT NULL AND "decidedById" IS NOT NULL)
  );

CREATE TRIGGER "CustomerLedgerEntry_append_only"
BEFORE UPDATE OR DELETE ON "CustomerLedgerEntry"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

CREATE TRIGGER "StockMovement_append_only"
BEFORE UPDATE OR DELETE ON "StockMovement"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

ALTER TABLE "CompanySettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CompanySettings" FORCE ROW LEVEL SECURITY;
CREATE POLICY "CompanySettings_company_isolation" ON "CompanySettings"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "Warehouse" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Warehouse" FORCE ROW LEVEL SECURITY;
CREATE POLICY "Warehouse_company_isolation" ON "Warehouse"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "StockBalance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockBalance" FORCE ROW LEVEL SECURITY;
CREATE POLICY "StockBalance_company_isolation" ON "StockBalance"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "StockMovement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockMovement" FORCE ROW LEVEL SECURITY;
CREATE POLICY "StockMovement_company_isolation" ON "StockMovement"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "Invoice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Invoice" FORCE ROW LEVEL SECURITY;
CREATE POLICY "Invoice_company_isolation" ON "Invoice"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "InvoiceItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InvoiceItem" FORCE ROW LEVEL SECURITY;
CREATE POLICY "InvoiceItem_company_isolation" ON "InvoiceItem"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" FORCE ROW LEVEL SECURITY;
CREATE POLICY "Payment_company_isolation" ON "Payment"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "PaymentAllocation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentAllocation" FORCE ROW LEVEL SECURITY;
CREATE POLICY "PaymentAllocation_company_isolation" ON "PaymentAllocation"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "SalesReturn" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SalesReturn" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SalesReturn_company_isolation" ON "SalesReturn"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "SalesReturnItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SalesReturnItem" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SalesReturnItem_company_isolation" ON "SalesReturnItem"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "CustomerLedgerEntry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CustomerLedgerEntry" FORCE ROW LEVEL SECURITY;
CREATE POLICY "CustomerLedgerEntry_company_isolation" ON "CustomerLedgerEntry"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "ApprovalRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApprovalRequest" FORCE ROW LEVEL SECURITY;
CREATE POLICY "ApprovalRequest_company_isolation" ON "ApprovalRequest"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
