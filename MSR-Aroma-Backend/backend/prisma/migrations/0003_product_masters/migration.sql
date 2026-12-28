-- CreateEnum
CREATE TYPE "ProductKind" AS ENUM ('RAW_MATERIAL', 'FINISHED_GOODS', 'PACKAGING_MATERIAL');

-- CreateEnum
CREATE TYPE "PriceChannel" AS ENUM ('SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER', 'DIRECT_CUSTOMER');

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "imageReference" TEXT,
    "kind" "ProductKind" NOT NULL,
    "categoryId" TEXT,
    "brandId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnitOfMeasurement" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnitOfMeasurement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnitConversion" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "fromUnitId" TEXT NOT NULL,
    "toUnitId" TEXT NOT NULL,
    "multiplier" DECIMAL(18,6) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UnitConversion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackagingType" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PackagingType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SKU" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "barcode" TEXT,
    "packSize" DECIMAL(18,3) NOT NULL,
    "unitId" TEXT NOT NULL,
    "packagingTypeId" TEXT,
    "unitsPerCarton" INTEGER NOT NULL,
    "cartonsPerCase" INTEGER,
    "manufacturingCostPaise" BIGINT,
    "purchasePricePaise" BIGINT,
    "mrpPaise" BIGINT NOT NULL,
    "minimumStock" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "reorderLevel" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "maximumStock" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "batchTracking" BOOLEAN NOT NULL DEFAULT false,
    "expiryTracking" BOOLEAN NOT NULL DEFAULT false,
    "shelfLifeDays" INTEGER,
    "storageInstructions" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SKU_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductTaxConfiguration" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "hsnCode" TEXT NOT NULL,
    "classification" TEXT NOT NULL,
    "gstRate" DECIMAL(7,4) NOT NULL,
    "cgstRate" DECIMAL(7,4) NOT NULL,
    "sgstRate" DECIMAL(7,4) NOT NULL,
    "igstRate" DECIMAL(7,4) NOT NULL,
    "cessRate" DECIMAL(7,4) NOT NULL DEFAULT 0,
    "effectiveFrom" DATE NOT NULL,
    "effectiveTo" DATE,
    "verifiedAt" TIMESTAMP(3),
    "verifiedById" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductTaxConfiguration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceList" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channel" "PriceChannel" NOT NULL,
    "customerId" TEXT,
    "taxInclusive" BOOLEAN NOT NULL DEFAULT false,
    "effectiveFrom" DATE NOT NULL,
    "effectiveTo" DATE,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceListItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "priceListId" TEXT NOT NULL,
    "skuId" TEXT NOT NULL,
    "minimumQuantity" DECIMAL(18,3) NOT NULL DEFAULT 1,
    "pricePaise" BIGINT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceListItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceHistory" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "priceListItemId" TEXT NOT NULL,
    "previousPaise" BIGINT,
    "newPaise" BIGINT NOT NULL,
    "reason" TEXT NOT NULL,
    "changedById" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductCategory_companyId_parentId_idx" ON "ProductCategory"("companyId", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_companyId_id_key" ON "ProductCategory"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_companyId_name_key" ON "ProductCategory"("companyId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_companyId_id_key" ON "Brand"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_companyId_name_key" ON "Brand"("companyId", "name");

-- CreateIndex
CREATE INDEX "Product_companyId_name_idx" ON "Product"("companyId", "name");

-- CreateIndex
CREATE INDEX "Product_companyId_active_kind_idx" ON "Product"("companyId", "active", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "Product_companyId_id_key" ON "Product"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Product_companyId_code_key" ON "Product"("companyId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "UnitOfMeasurement_companyId_id_key" ON "UnitOfMeasurement"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "UnitOfMeasurement_companyId_code_key" ON "UnitOfMeasurement"("companyId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "UnitConversion_companyId_fromUnitId_toUnitId_key" ON "UnitConversion"("companyId", "fromUnitId", "toUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "PackagingType_companyId_id_key" ON "PackagingType"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PackagingType_companyId_name_key" ON "PackagingType"("companyId", "name");

-- CreateIndex
CREATE INDEX "SKU_companyId_productId_active_idx" ON "SKU"("companyId", "productId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "SKU_companyId_id_key" ON "SKU"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SKU_companyId_code_key" ON "SKU"("companyId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "SKU_companyId_barcode_key" ON "SKU"("companyId", "barcode");

-- CreateIndex
CREATE INDEX "ProductTaxConfiguration_companyId_hsnCode_idx" ON "ProductTaxConfiguration"("companyId", "hsnCode");

-- CreateIndex
CREATE UNIQUE INDEX "ProductTaxConfiguration_companyId_productId_effectiveFrom_key" ON "ProductTaxConfiguration"("companyId", "productId", "effectiveFrom");

-- CreateIndex
CREATE INDEX "PriceList_companyId_channel_effectiveFrom_idx" ON "PriceList"("companyId", "channel", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "PriceList_companyId_id_key" ON "PriceList"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PriceListItem_companyId_id_key" ON "PriceListItem"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PriceListItem_companyId_priceListId_skuId_minimumQuantity_key" ON "PriceListItem"("companyId", "priceListId", "skuId", "minimumQuantity");

-- CreateIndex
CREATE INDEX "PriceHistory_companyId_priceListItemId_changedAt_idx" ON "PriceHistory"("companyId", "priceListItemId", "changedAt");

-- AddForeignKey
ALTER TABLE "ProductCategory" ADD CONSTRAINT "ProductCategory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCategory" ADD CONSTRAINT "ProductCategory_companyId_parentId_fkey" FOREIGN KEY ("companyId", "parentId") REFERENCES "ProductCategory"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Brand" ADD CONSTRAINT "Brand_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_companyId_categoryId_fkey" FOREIGN KEY ("companyId", "categoryId") REFERENCES "ProductCategory"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_companyId_brandId_fkey" FOREIGN KEY ("companyId", "brandId") REFERENCES "Brand"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnitOfMeasurement" ADD CONSTRAINT "UnitOfMeasurement_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnitConversion" ADD CONSTRAINT "UnitConversion_companyId_fromUnitId_fkey" FOREIGN KEY ("companyId", "fromUnitId") REFERENCES "UnitOfMeasurement"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnitConversion" ADD CONSTRAINT "UnitConversion_companyId_toUnitId_fkey" FOREIGN KEY ("companyId", "toUnitId") REFERENCES "UnitOfMeasurement"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackagingType" ADD CONSTRAINT "PackagingType_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SKU" ADD CONSTRAINT "SKU_companyId_productId_fkey" FOREIGN KEY ("companyId", "productId") REFERENCES "Product"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SKU" ADD CONSTRAINT "SKU_companyId_unitId_fkey" FOREIGN KEY ("companyId", "unitId") REFERENCES "UnitOfMeasurement"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SKU" ADD CONSTRAINT "SKU_companyId_packagingTypeId_fkey" FOREIGN KEY ("companyId", "packagingTypeId") REFERENCES "PackagingType"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductTaxConfiguration" ADD CONSTRAINT "ProductTaxConfiguration_companyId_productId_fkey" FOREIGN KEY ("companyId", "productId") REFERENCES "Product"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceList" ADD CONSTRAINT "PriceList_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceListItem" ADD CONSTRAINT "PriceListItem_companyId_priceListId_fkey" FOREIGN KEY ("companyId", "priceListId") REFERENCES "PriceList"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceListItem" ADD CONSTRAINT "PriceListItem_companyId_skuId_fkey" FOREIGN KEY ("companyId", "skuId") REFERENCES "SKU"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceHistory" ADD CONSTRAINT "PriceHistory_companyId_priceListItemId_fkey" FOREIGN KEY ("companyId", "priceListItemId") REFERENCES "PriceListItem"("companyId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Database-level invariants for master data.
ALTER TABLE "UnitConversion" ADD CONSTRAINT "unit_conversion_positive" CHECK ("multiplier" > 0 AND "fromUnitId" <> "toUnitId");
ALTER TABLE "SKU" ADD CONSTRAINT "sku_values_valid" CHECK ("packSize" > 0 AND "unitsPerCarton" > 0 AND ("cartonsPerCase" IS NULL OR "cartonsPerCase" > 0) AND "mrpPaise" >= 0 AND ("manufacturingCostPaise" IS NULL OR "manufacturingCostPaise" >= 0) AND ("purchasePricePaise" IS NULL OR "purchasePricePaise" >= 0) AND "minimumStock" >= 0 AND "reorderLevel" >= 0 AND "maximumStock" >= 0 AND ("shelfLifeDays" IS NULL OR "shelfLifeDays" > 0));
ALTER TABLE "PriceListItem" ADD CONSTRAINT "price_item_values_valid" CHECK ("minimumQuantity" > 0 AND "pricePaise" >= 0);
ALTER TABLE "PriceHistory" ADD CONSTRAINT "price_history_values_valid" CHECK ("newPaise" >= 0 AND ("previousPaise" IS NULL OR "previousPaise" >= 0));
ALTER TABLE "PriceList" ADD CONSTRAINT "price_list_dates_valid" CHECK ("effectiveTo" IS NULL OR "effectiveTo" >= "effectiveFrom");
ALTER TABLE "ProductTaxConfiguration" ADD CONSTRAINT "tax_values_valid" CHECK ("gstRate" BETWEEN 0 AND 100 AND "cgstRate" BETWEEN 0 AND 100 AND "sgstRate" BETWEEN 0 AND 100 AND "igstRate" BETWEEN 0 AND 100 AND "cessRate" BETWEEN 0 AND 100 AND ("effectiveTo" IS NULL OR "effectiveTo" >= "effectiveFrom") AND (("verifiedAt" IS NULL) = ("verifiedById" IS NULL)));
ALTER TABLE "Product" ADD CONSTRAINT "product_creator_fkey" FOREIGN KEY ("companyId", "createdById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "Product" ADD CONSTRAINT "product_updater_fkey" FOREIGN KEY ("companyId", "updatedById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "SKU" ADD CONSTRAINT "sku_creator_fkey" FOREIGN KEY ("companyId", "createdById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "SKU" ADD CONSTRAINT "sku_updater_fkey" FOREIGN KEY ("companyId", "updatedById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "PriceList" ADD CONSTRAINT "price_list_customer_fkey" FOREIGN KEY ("companyId", "customerId") REFERENCES "Party"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "PriceList" ADD CONSTRAINT "price_list_creator_fkey" FOREIGN KEY ("companyId", "createdById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "PriceList" ADD CONSTRAINT "price_list_updater_fkey" FOREIGN KEY ("companyId", "updatedById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "PriceHistory" ADD CONSTRAINT "price_history_actor_fkey" FOREIGN KEY ("companyId", "changedById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "ProductTaxConfiguration" ADD CONSTRAINT "tax_creator_fkey" FOREIGN KEY ("companyId", "createdById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;
ALTER TABLE "ProductTaxConfiguration" ADD CONSTRAINT "tax_verifier_fkey" FOREIGN KEY ("companyId", "verifiedById") REFERENCES "User"("companyId", "id") ON DELETE RESTRICT;

CREATE TRIGGER "PriceHistory_append_only" BEFORE UPDATE OR DELETE ON "PriceHistory" FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

ALTER TABLE "ProductCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductCategory" FORCE ROW LEVEL SECURITY;
CREATE POLICY "ProductCategory_company_isolation" ON "ProductCategory" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "Brand" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Brand" FORCE ROW LEVEL SECURITY;
CREATE POLICY "Brand_company_isolation" ON "Brand" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Product" FORCE ROW LEVEL SECURITY;
CREATE POLICY "Product_company_isolation" ON "Product" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "UnitOfMeasurement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UnitOfMeasurement" FORCE ROW LEVEL SECURITY;
CREATE POLICY "UnitOfMeasurement_company_isolation" ON "UnitOfMeasurement" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "UnitConversion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UnitConversion" FORCE ROW LEVEL SECURITY;
CREATE POLICY "UnitConversion_company_isolation" ON "UnitConversion" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "PackagingType" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PackagingType" FORCE ROW LEVEL SECURITY;
CREATE POLICY "PackagingType_company_isolation" ON "PackagingType" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "SKU" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SKU" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SKU_company_isolation" ON "SKU" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "ProductTaxConfiguration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductTaxConfiguration" FORCE ROW LEVEL SECURITY;
CREATE POLICY "ProductTaxConfiguration_company_isolation" ON "ProductTaxConfiguration" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "PriceList" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceList" FORCE ROW LEVEL SECURITY;
CREATE POLICY "PriceList_company_isolation" ON "PriceList" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "PriceListItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceListItem" FORCE ROW LEVEL SECURITY;
CREATE POLICY "PriceListItem_company_isolation" ON "PriceListItem" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));
ALTER TABLE "PriceHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceHistory" FORCE ROW LEVEL SECURITY;
CREATE POLICY "PriceHistory_company_isolation" ON "PriceHistory" USING ("companyId" = NULLIF(current_setting('app.company_id', true), '')) WITH CHECK ("companyId" = NULLIF(current_setting('app.company_id', true), ''));

