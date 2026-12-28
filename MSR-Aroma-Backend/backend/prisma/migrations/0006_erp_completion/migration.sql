-- AlterEnum
ALTER TYPE "StockMovementKind" ADD VALUE IF NOT EXISTS 'EXPIRED';
ALTER TYPE "StockMovementKind" ADD VALUE IF NOT EXISTS 'QUARANTINE';
ALTER TYPE "StockMovementKind" ADD VALUE IF NOT EXISTS 'TRANSFER_OUT';
ALTER TYPE "StockMovementKind" ADD VALUE IF NOT EXISTS 'TRANSFER_IN';

-- CreateEnum
CREATE TYPE "SalesOrderStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'CONFIRMED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CreditNoteStatus" AS ENUM ('ISSUED', 'REVERSED');

-- AlterTable Warehouse
ALTER TABLE "Warehouse"
  ADD COLUMN "address" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "city" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "state" TEXT NOT NULL DEFAULT '';

-- AlterTable StockBalance
ALTER TABLE "StockBalance"
  ADD COLUMN "manufacturingDate" DATE,
  ADD COLUMN "quarantinedQuantity" DECIMAL(18,3) NOT NULL DEFAULT 0,
  ADD COLUMN "damagedQuantity" DECIMAL(18,3) NOT NULL DEFAULT 0,
  ADD COLUMN "expiredQuantity" DECIMAL(18,3) NOT NULL DEFAULT 0,
  ADD COLUMN "reorderLevel" DECIMAL(18,3) NOT NULL DEFAULT 0;

ALTER TABLE "StockBalance"
  ADD CONSTRAINT "StockBalance_buckets_nonnegative_check"
  CHECK ("quarantinedQuantity" >= 0 AND "damagedQuantity" >= 0 AND "expiredQuantity" >= 0 AND "reorderLevel" >= 0);

-- AlterTable StockMovement
ALTER TABLE "StockMovement"
  ADD COLUMN "toWarehouseId" TEXT,
  ADD COLUMN "manufacturingDate" DATE,
  ADD COLUMN "direction" TEXT NOT NULL DEFAULT 'IN',
  ADD COLUMN "sourceBucket" TEXT NOT NULL DEFAULT 'AVAILABLE',
  ADD COLUMN "targetBucket" TEXT NOT NULL DEFAULT 'AVAILABLE';

ALTER TABLE "StockMovement"
  ADD CONSTRAINT "StockMovement_direction_check"
  CHECK ("direction" IN ('IN', 'OUT', 'MOVE'));

-- AlterTable Invoice
ALTER TABLE "Invoice"
  ADD COLUMN "salesOrderId" TEXT,
  ADD COLUMN "dueDate" DATE,
  ADD COLUMN "rejectedById" TEXT,
  ADD COLUMN "rejectedAt" TIMESTAMP(3),
  ADD COLUMN "reversedById" TEXT,
  ADD COLUMN "reversedAt" TIMESTAMP(3),
  ADD COLUMN "reversalReason" TEXT;

-- AlterTable InvoiceItem
ALTER TABLE "InvoiceItem"
  ADD COLUMN "salesOrderItemId" TEXT;

-- AlterTable Payment
ALTER TABLE "Payment"
  ADD COLUMN "bouncedAt" TIMESTAMP(3),
  ADD COLUMN "bouncedReason" TEXT,
  ADD COLUMN "reversedAt" TIMESTAMP(3),
  ADD COLUMN "reversedById" TEXT,
  ADD COLUMN "reversalReason" TEXT;

-- AlterTable SalesReturn
ALTER TABLE "SalesReturn"
  ADD COLUMN "rejectionReason" TEXT,
  ADD COLUMN "rejectedById" TEXT,
  ADD COLUMN "rejectedAt" TIMESTAMP(3);

-- CreateTable EmployeeMonthlyTarget
CREATE TABLE "EmployeeMonthlyTarget" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "yearMonth" TEXT NOT NULL,
  "targetPaise" BIGINT NOT NULL DEFAULT 0,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "EmployeeMonthlyTarget_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeeMonthlyTarget_companyId_id_key" ON "EmployeeMonthlyTarget"("companyId", "id");
CREATE UNIQUE INDEX "EmployeeMonthlyTarget_companyId_userId_yearMonth_key" ON "EmployeeMonthlyTarget"("companyId", "userId", "yearMonth");
CREATE INDEX "EmployeeMonthlyTarget_companyId_yearMonth_idx" ON "EmployeeMonthlyTarget"("companyId", "yearMonth");

ALTER TABLE "EmployeeMonthlyTarget"
  ADD CONSTRAINT "EmployeeMonthlyTarget_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "EmployeeMonthlyTarget_companyId_userId_fkey" FOREIGN KEY ("companyId", "userId") REFERENCES "User"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "EmployeeMonthlyTarget_nonnegative_check" CHECK ("targetPaise" >= 0);

-- CreateTable SalesOrder
CREATE TABLE "SalesOrder" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "orderNumber" TEXT NOT NULL,
  "dealerId" TEXT NOT NULL,
  "warehouseId" TEXT NOT NULL,
  "status" "SalesOrderStatus" NOT NULL DEFAULT 'DRAFT',
  "expectedDeliveryDate" DATE,
  "remarks" TEXT NOT NULL DEFAULT '',
  "taxablePaise" BIGINT NOT NULL DEFAULT 0,
  "discountPaise" BIGINT NOT NULL DEFAULT 0,
  "gstPaise" BIGINT NOT NULL DEFAULT 0,
  "totalPaise" BIGINT NOT NULL DEFAULT 0,
  "idempotencyKey" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdById" TEXT NOT NULL,
  "approvedById" TEXT,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "SalesOrder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SalesOrder_companyId_id_key" ON "SalesOrder"("companyId", "id");
CREATE UNIQUE INDEX "SalesOrder_companyId_orderNumber_key" ON "SalesOrder"("companyId", "orderNumber");
CREATE UNIQUE INDEX "SalesOrder_companyId_idempotencyKey_key" ON "SalesOrder"("companyId", "idempotencyKey");
CREATE INDEX "SalesOrder_companyId_dealerId_status_createdAt_idx" ON "SalesOrder"("companyId", "dealerId", "status", "createdAt");

ALTER TABLE "SalesOrder"
  ADD CONSTRAINT "SalesOrder_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "SalesOrder_companyId_dealerId_fkey" FOREIGN KEY ("companyId", "dealerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "SalesOrder_companyId_warehouseId_fkey" FOREIGN KEY ("companyId", "warehouseId") REFERENCES "Warehouse"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "SalesOrder_amounts_nonnegative_check" CHECK ("taxablePaise" >= 0 AND "discountPaise" >= 0 AND "gstPaise" >= 0 AND "totalPaise" >= 0),
  ADD CONSTRAINT "SalesOrder_version_positive_check" CHECK ("version" > 0);

-- CreateTable SalesOrderItem
CREATE TABLE "SalesOrderItem" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "skuId" TEXT NOT NULL,
  "lineNumber" INTEGER NOT NULL,
  "descriptionSnapshot" TEXT NOT NULL,
  "quantity" DECIMAL(18,3) NOT NULL,
  "fulfilledQuantity" DECIMAL(18,3) NOT NULL DEFAULT 0,
  "unitPricePaise" BIGINT NOT NULL,
  "discountBasisPoints" INTEGER NOT NULL DEFAULT 0,
  "discountPaise" BIGINT NOT NULL,
  "taxablePaise" BIGINT NOT NULL,
  "gstRateBasisPoints" INTEGER NOT NULL DEFAULT 0,
  "gstPaise" BIGINT NOT NULL,
  "totalPaise" BIGINT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SalesOrderItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SalesOrderItem_companyId_id_key" ON "SalesOrderItem"("companyId", "id");
CREATE UNIQUE INDEX "SalesOrderItem_companyId_orderId_lineNumber_key" ON "SalesOrderItem"("companyId", "orderId", "lineNumber");
CREATE INDEX "SalesOrderItem_companyId_skuId_orderId_idx" ON "SalesOrderItem"("companyId", "skuId", "orderId");

ALTER TABLE "SalesOrderItem"
  ADD CONSTRAINT "SalesOrderItem_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "SalesOrderItem_companyId_orderId_fkey" FOREIGN KEY ("companyId", "orderId") REFERENCES "SalesOrder"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "SalesOrderItem_companyId_skuId_fkey" FOREIGN KEY ("companyId", "skuId") REFERENCES "SKU"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "SalesOrderItem_values_valid_check" CHECK (
    "quantity" > 0 AND "fulfilledQuantity" >= 0 AND "fulfilledQuantity" <= "quantity" AND
    "unitPricePaise" >= 0 AND "discountBasisPoints" BETWEEN 0 AND 10000 AND
    "discountPaise" >= 0 AND "taxablePaise" >= 0 AND "gstRateBasisPoints" BETWEEN 0 AND 10000 AND
    "gstPaise" >= 0 AND "totalPaise" = "taxablePaise" + "gstPaise"
  );

-- Add FK Invoice -> SalesOrder
ALTER TABLE "Invoice"
  ADD CONSTRAINT "Invoice_companyId_salesOrderId_fkey" FOREIGN KEY ("companyId", "salesOrderId") REFERENCES "SalesOrder"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable CreditNote
CREATE TABLE "CreditNote" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "creditNoteNumber" TEXT NOT NULL,
  "dealerId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "salesReturnId" TEXT NOT NULL,
  "status" "CreditNoteStatus" NOT NULL DEFAULT 'ISSUED',
  "amountPaise" BIGINT NOT NULL,
  "reason" TEXT NOT NULL,
  "issuedById" TEXT NOT NULL,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "CreditNote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CreditNote_salesReturnId_key" ON "CreditNote"("salesReturnId");
CREATE UNIQUE INDEX "CreditNote_companyId_id_key" ON "CreditNote"("companyId", "id");
CREATE UNIQUE INDEX "CreditNote_companyId_salesReturnId_key" ON "CreditNote"("companyId", "salesReturnId");
CREATE UNIQUE INDEX "CreditNote_companyId_creditNoteNumber_key" ON "CreditNote"("companyId", "creditNoteNumber");
CREATE INDEX "CreditNote_companyId_dealerId_issuedAt_idx" ON "CreditNote"("companyId", "dealerId", "issuedAt");

ALTER TABLE "CreditNote"
  ADD CONSTRAINT "CreditNote_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "CreditNote_companyId_dealerId_fkey" FOREIGN KEY ("companyId", "dealerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "CreditNote_companyId_invoiceId_fkey" FOREIGN KEY ("companyId", "invoiceId") REFERENCES "Invoice"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "CreditNote_companyId_salesReturnId_fkey" FOREIGN KEY ("companyId", "salesReturnId") REFERENCES "SalesReturn"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "CreditNote_amount_nonnegative_check" CHECK ("amountPaise" >= 0);

-- Enable RLS for new tables
ALTER TABLE "EmployeeMonthlyTarget" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmployeeMonthlyTarget" FORCE ROW LEVEL SECURITY;
CREATE POLICY "EmployeeMonthlyTarget_company_isolation" ON "EmployeeMonthlyTarget"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "SalesOrder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SalesOrder" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SalesOrder_company_isolation" ON "SalesOrder"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "SalesOrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SalesOrderItem" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SalesOrderItem_company_isolation" ON "SalesOrderItem"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

ALTER TABLE "CreditNote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CreditNote" FORCE ROW LEVEL SECURITY;
CREATE POLICY "CreditNote_company_isolation" ON "CreditNote"
  USING ("companyId" = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

-- Grant DML to msr_app role if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'msr_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON "EmployeeMonthlyTarget", "SalesOrder", "SalesOrderItem", "CreditNote" TO msr_app;
  END IF;
END $$;
