CREATE TYPE "PartyKind" AS ENUM (
  'SUPER_STOCKIST',
  'DISTRIBUTOR',
  'RETAILER',
  'DIRECT_CUSTOMER'
);

CREATE TYPE "OpeningBalanceDirection" AS ENUM ('DEBIT', 'CREDIT');

ALTER TABLE "Party"
  ADD COLUMN "contactPerson" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "mobile" TEXT,
  ADD COLUMN "alternateMobile" TEXT,
  ADD COLUMN "email" TEXT,
  ADD COLUMN "gstin" TEXT,
  ADD COLUMN "billingAddress" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "shippingAddress" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "state" TEXT,
  ADD COLUMN "district" TEXT,
  ADD COLUMN "city" TEXT,
  ADD COLUMN "pincode" TEXT,
  ADD COLUMN "territory" TEXT,
  ADD COLUMN "dealerType" "PartyKind" NOT NULL DEFAULT 'RETAILER',
  ADD COLUMN "parentPartyId" TEXT,
  ADD COLUMN "openingBalancePaise" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "openingBalanceDirection" "OpeningBalanceDirection" NOT NULL DEFAULT 'DEBIT',
  ADD COLUMN "openingBalanceDate" DATE,
  ADD COLUMN "creditLimitPaise" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "paymentTermsDays" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "pricingCategory" "PriceChannel" NOT NULL DEFAULT 'DIRECT_CUSTOMER',
  ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX "Party_companyId_gstin_key" ON "Party"("companyId", "gstin");
CREATE INDEX "Party_companyId_businessName_idx" ON "Party"("companyId", "businessName");
CREATE INDEX "Party_companyId_state_district_idx" ON "Party"("companyId", "state", "district");
CREATE INDEX "Party_companyId_parentPartyId_idx" ON "Party"("companyId", "parentPartyId");

ALTER TABLE "Party"
  ADD CONSTRAINT "Party_companyId_parentPartyId_fkey"
  FOREIGN KEY ("companyId", "parentPartyId")
  REFERENCES "Party"("companyId", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "Party_openingBalancePaise_nonnegative_check"
  CHECK ("openingBalancePaise" >= 0),
  ADD CONSTRAINT "Party_creditLimitPaise_nonnegative_check"
  CHECK ("creditLimitPaise" >= 0),
  ADD CONSTRAINT "Party_paymentTermsDays_range_check"
  CHECK ("paymentTermsDays" BETWEEN 0 AND 365),
  ADD CONSTRAINT "Party_version_positive_check"
  CHECK ("version" > 0);
