export type InventoryType = 'RAW_MATERIAL' | 'FINISHED_GOODS' | 'PACKAGING_MATERIAL';
export type ProductStatus = 'Active' | 'Inactive';
export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Near Expiry' | 'Expired' | 'Quarantined';
export type DealerPricingTier = 'SUPER_STOCKIST' | 'DISTRIBUTOR' | 'RETAILER' | 'DIRECT_CUSTOMER';
export type WeightUnit = 'g' | 'kg' | 'tonne';

export interface ProductTaxInfo {
  hsnCode: string;
  gstClassification: string;
  gstRate: number;
  pricingMode: 'Tax Inclusive' | 'Tax Exclusive';
  effectiveDate: string;
  status: 'Demo - CA Confirmation Required' | 'Verified';
}

export interface ProductRecord {
  id: string;
  code: string;
  name: string;
  brand: string;
  category: string;
  inventoryType: InventoryType;
  description: string;
  imagePlaceholder: string;
  status: ProductStatus;
  tax: ProductTaxInfo;
  transactionHistoryCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SkuRecord {
  id: string;
  productId: string;
  code: string;
  barcode: string;
  packSize: string;
  weight: number;
  weightUnit: WeightUnit;
  unitOfSale: string;
  packagingType: string;
  unitsPerCarton: number;
  cartonsPerCase?: number;
  manufacturingCostPaise: number;
  purchasePricePaise: number;
  mrpPaise: number;
  sellingPricePaise: number;
  superStockistPricePaise: number;
  distributorPricePaise: number;
  retailerPricePaise: number;
  minimumStock: number;
  reorderLevel: number;
  maximumStock: number;
  batchTracking: boolean;
  expiryTracking: boolean;
  shelfLifeDays?: number;
  storageInstructions: string;
  status: ProductStatus;
  effectiveDate: string;
}

export interface StockRecord {
  id: string;
  skuId: string;
  warehouse: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  physicalStock: number;
  reservedStock: number;
  quarantinedStock: number;
  damagedStock: number;
  reorderLevel: number;
}

export interface PriceHistoryRecord {
  id: string;
  productId: string;
  skuId: string;
  priceCategory:
    | 'Manufacturing Cost'
    | 'Purchase Price'
    | 'MRP'
    | 'Standard Selling Price'
    | 'Super Stockist Price'
    | 'Distributor Price'
    | 'Retailer Price';
  previousPaise: number;
  newPaise: number;
  effectiveDate: string;
  updatedBy: string;
  updatedAt: string;
  reason: string;
}

export interface FuturePriceRecord {
  id: string;
  skuId: string;
  priceCategory: 'MRP' | 'Standard Selling Price' | 'Super Stockist Price' | 'Distributor Price' | 'Retailer Price';
  newPaise: number;
  effectiveDate: string;
  status: 'Scheduled';
}

export interface ProductActivityRecord {
  id: string;
  productId: string;
  date: string;
  time: string;
  actor: string;
  action: string;
  detail: string;
}
