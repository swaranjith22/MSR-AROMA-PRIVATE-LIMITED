-- Baseline for the original db-push development schema.
-- Existing databases mark this migration as applied; fresh databases execute it.
CREATE TYPE "Role" AS ENUM (
  'SUPER_ADMIN',
  'ADMIN',
  'GENERAL_MANAGER',
  'SALES_MANAGER',
  'SALES_EMPLOYEE',
  'ACCOUNTANT',
  'PURCHASE_MANAGER',
  'STOCK_MANAGER',
  'PRODUCTION_MANAGER',
  'CA',
  'SUPER_STOCKIST',
  'DISTRIBUTOR',
  'RETAILER'
);

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Session" (
  "digest" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("digest")
);

CREATE TABLE "Party" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "dealerCode" TEXT NOT NULL,
  "businessName" TEXT NOT NULL,
  "assignedTo" TEXT NOT NULL,
  CONSTRAINT "Party_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_companyId_id_key" ON "User"("companyId", "id");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE UNIQUE INDEX "Party_companyId_dealerCode_key" ON "Party"("companyId", "dealerCode");
CREATE INDEX "Party_companyId_assignedTo_idx" ON "Party"("companyId", "assignedTo");

ALTER TABLE "Session"
  ADD CONSTRAINT "Session_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Party"
  ADD CONSTRAINT "Party_companyId_assignedTo_fkey"
  FOREIGN KEY ("companyId", "assignedTo") REFERENCES "User"("companyId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
