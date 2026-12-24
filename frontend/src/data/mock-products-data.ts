import {
  FuturePriceRecord,
  PriceHistoryRecord,
  ProductActivityRecord,
  ProductRecord,
  SkuRecord,
  StockRecord,
} from '@/types/products';

export const PRODUCT_CATEGORIES = [
  'Ground Spices',
  'Blended Masalas',
  'Whole Spices',
  'Raw Materials',
  'Packaging Materials',
  'Finished Goods',
] as const;

export const INITIAL_PRODUCTS: ProductRecord[] = [
  ['prd-chilli', 'CHL', 'Chilli Powder', 'Ground Spices', '₹ 25 - ₹ 50 manufacturing reference'],
  ['prd-haldi', 'HLD', 'Haldi Powder', 'Ground Spices', 'Pure turmeric powder'],
  ['prd-coriander', 'COR', 'Coriander Powder', 'Ground Spices', 'Fresh coriander powder'],
  ['prd-jeera', 'JER', 'Jeera Powder', 'Ground Spices', 'Cumin powder'],
  ['prd-chicken', 'CHK', 'Chicken Masala', 'Blended Masalas', 'Blended spice mix'],
  ['prd-mutton', 'MTN', 'Mutton Masala', 'Blended Masalas', 'Blended spice mix'],
  ['prd-garam', 'GRM', 'Garam Masala', 'Blended Masalas', 'Traditional blended spice mix'],
].map(([id, codeSuffix, name, category, description], index) => ({
  id: id as string,
  code: `MSR-${codeSuffix}`,
  name: name as string,
  brand: 'MSR AROMA',
  category: category as string,
  inventoryType: 'FINISHED_GOODS',
  description: description as string,
  imagePlaceholder: `Branded placeholder · ${name}`,
  status: 'Active',
  tax: {
    hsnCode: '',
    gstClassification: 'Demo tax setting - unverified',
    gstRate: 0,
    pricingMode: 'Tax Exclusive',
    effectiveDate: '2026-12-24',
    status: 'Demo - CA Confirmation Required',
  },
  transactionHistoryCount: index < 5 ? 12 + index : 4,
  createdAt: '2026-10-01',
  updatedAt: '2026-12-20',
}));

INITIAL_PRODUCTS.push(
  {
    id: 'prd-dry-chilli',
    code: 'RM-CHILLI',
    name: 'Dry Red Chilli',
    brand: 'MSR AROMA',
    category: 'Raw Materials',
    inventoryType: 'RAW_MATERIAL',
    description: 'Raw material demo record.',
    imagePlaceholder: 'Raw material placeholder',
    status: 'Active',
    tax: { hsnCode: '', gstClassification: 'Demo tax setting - unverified', gstRate: 0, pricingMode: 'Tax Exclusive', effectiveDate: '2026-12-24', status: 'Demo - CA Confirmation Required' },
    transactionHistoryCount: 8,
    createdAt: '2026-10-01',
    updatedAt: '2026-12-18',
  },
  {
    id: 'prd-pouch-100',
    code: 'PKG-P100',
    name: '100g Printed Pouch',
    brand: 'MSR AROMA',
    category: 'Packaging Materials',
    inventoryType: 'PACKAGING_MATERIAL',
    description: 'Packaging material demo record.',
    imagePlaceholder: 'Packaging placeholder',
    status: 'Active',
    tax: { hsnCode: '', gstClassification: 'Demo tax setting - unverified', gstRate: 0, pricingMode: 'Tax Exclusive', effectiveDate: '2026-12-24', status: 'Demo - CA Confirmation Required' },
    transactionHistoryCount: 5,
    createdAt: '2026-10-01',
    updatedAt: '2026-12-18',
  }
);

const PACKS = [
  { label: '25g', weight: 25, unit: 'g', factor: 1 },
  { label: '50g', weight: 50, unit: 'g', factor: 1 },
  { label: '100g', weight: 100, unit: 'g', factor: 1 },
  { label: '200g', weight: 200, unit: 'g', factor: 1 },
  { label: '250g', weight: 250, unit: 'g', factor: 1 },
];

export const INITIAL_SKUS: SkuRecord[] = INITIAL_PRODUCTS
  .filter((p) => p.inventoryType === 'FINISHED_GOODS')
  .flatMap((product, productIndex) =>
    PACKS.map((pack, packIndex) => {
      const codeSuffix = String(pack.weight).padStart(3, '0');
      const baseSkuCode = `MSR-${product.code.replace('MSR-', '')}-${codeSuffix}`;
      const mrp = (productIndex + 1) * 1000 + packIndex * 500;
      return {
        id: `sku-${product.id}-${pack.label.replace(/[^a-z0-9]/gi, '').toLowerCase()}`,
        productId: product.id,
        code: baseSkuCode,
        barcode: `DEM0${String(productIndex + 1).padStart(2, '0')}${String(pack.weight).padStart(4, '0')}`,
        packSize: pack.label,
        weight: pack.weight,
        weightUnit: 'g',
        unitOfSale: 'Packets',
        packagingType: 'Laminated pouch',
        unitsPerCarton: pack.label === '25g' ? 100 : pack.label === '50g' ? 80 : pack.label === '100g' ? 50 : 40,
        cartonsPerCase: 10,
        manufacturingCostPaise: 2500 + packIndex * 300,
        purchasePricePaise: 3000 + packIndex * 350,
        mrpPaise: mrp,
        sellingPricePaise: mrp - 500,
        superStockistPricePaise: mrp - 1800,
        distributorPricePaise: mrp - 1400,
        retailerPricePaise: mrp - 800,
        minimumStock: 30,
        reorderLevel: 60,
        maximumStock: 1500,
        batchTracking: true,
        expiryTracking: true,
        shelfLifeDays: 365,
        storageInstructions: 'Store in a cool, dry place away from direct sunlight.',
        status: productIndex === 6 && packIndex === 4 ? 'Inactive' : 'Active',
        effectiveDate: '2026-12-24',
      };
    })
  );

export const INITIAL_STOCK: StockRecord[] = INITIAL_SKUS.flatMap((sku, skuIndex) => [
  {
    id: `stk-${sku.id}-h`,
    skuId: sku.id,
    warehouse: 'Hyderabad Central Depot',
    batchNumber: `B${String(2600 + skuIndex).padStart(5, '0')}`,
    manufacturingDate: skuIndex % 7 === 0 ? '2026-08-10' : '2026-11-12',
    expiryDate: skuIndex % 7 === 0 ? '2027-01-10' : '2027-11-12',
    physicalStock: skuIndex % 11 === 0 ? 45 : skuIndex % 13 === 0 ? 12 : 480 - (skuIndex % 5) * 40,
    reservedStock: skuIndex % 9 === 0 ? 20 : 8,
    quarantinedStock: skuIndex % 17 === 0 ? 12 : 0,
    damagedStock: skuIndex % 19 === 0 ? 5 : 0,
    reorderLevel: sku.reorderLevel,
  },
]);

export const INITIAL_PRICE_HISTORY: PriceHistoryRecord[] = INITIAL_SKUS.slice(0, 12).flatMap((sku, index) =>
  ([
    ['MRP', sku.mrpPaise - 300, sku.mrpPaise],
    ['Distributor Price', sku.distributorPricePaise - 200, sku.distributorPricePaise],
  ] as const).map(([category, previousPaise, newPaise], categoryIndex) => ({
    id: `ph-${sku.id}-${categoryIndex}`,
    productId: sku.productId,
    skuId: sku.id,
    priceCategory: category,
    previousPaise,
    newPaise,
    effectiveDate: index % 2 === 0 ? '2026-12-01' : '2026-11-15',
    updatedBy: categoryIndex === 0 ? 'Meenakshi Verma' : 'Arjun Singh',
    updatedAt: '2026-12-20 14:30',
    reason: 'Periodic demo price review',
  }))
);

export const INITIAL_FUTURE_PRICES: FuturePriceRecord[] = INITIAL_SKUS.slice(0, 6).map((sku, index) => ({
  id: `fp-${sku.id}`,
  skuId: sku.id,
  priceCategory: 'Distributor Price',
  newPaise: sku.distributorPricePaise + 100,
  effectiveDate: index % 2 === 0 ? '2027-01-01' : '2027-02-01',
  status: 'Scheduled',
}));

export const INITIAL_PRODUCT_ACTIVITIES: ProductActivityRecord[] = INITIAL_PRODUCTS.slice(0, 7).map((product, index) => ({
  id: `pa-${product.id}`,
  productId: product.id,
  date: '24/12/2026',
  time: `${10 + index}:15 AM`,
  actor: 'Meenakshi Verma',
  action: index === 0 ? 'Catalogue reviewed' : 'Product master updated',
  detail: index === 0 ? 'Seven finished goods variants remain active for this demo.' : 'Mock catalogue information synchronized.',
}));
