import { DealerRecord } from '@/types/dealers';
import { DealerPricingTier, SkuRecord, StockRecord } from '@/types/products';

export function getAvailableStock(skuId: string, stock: StockRecord[]): number {
  return stock
    .filter((row) => row.skuId === skuId)
    .reduce(
      (total, row) =>
        total +
        Math.max(
          0,
          row.physicalStock -
            row.reservedStock -
            row.quarantinedStock -
            row.damagedStock
        ),
      0
    );
}

export function getSkuStockStatus(sku: SkuRecord, stock: StockRecord[]): 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Quarantined' {
  const available = getAvailableStock(sku.id, stock);
  if (stock.some((row) => row.skuId === sku.id && row.quarantinedStock > 0)) return 'Quarantined';
  if (available <= 0) return 'Out of Stock';
  if (available <= sku.reorderLevel) return 'Low Stock';
  return 'In Stock';
}

export function getDealerPricingTier(dealer: DealerRecord): DealerPricingTier {
  if (dealer.dealerType === 'Super Stockist') return 'SUPER_STOCKIST';
  if (dealer.dealerType === 'Distributor') return 'DISTRIBUTOR';
  if (dealer.dealerType === 'Retailer') return 'RETAILER';
  return 'DIRECT_CUSTOMER';
}

export function getApplicableSkuPrice(
  sku: SkuRecord,
  tier: DealerPricingTier,
  effectiveDate?: string
): number {
  void effectiveDate;
  switch (tier) {
    case 'SUPER_STOCKIST':
      return sku.superStockistPricePaise;
    case 'DISTRIBUTOR':
      return sku.distributorPricePaise;
    case 'RETAILER':
      return sku.retailerPricePaise;
    default:
      return sku.sellingPricePaise;
  }
}

export function generateSkuCode(productCode: string, packSize: string): string {
  const productPrefix = productCode.replace(/^MSR-/, '').replace(/[^A-Z0-9]/gi, '').slice(0, 3).toUpperCase();
  let grams = 0;
  const normalized = packSize.toLowerCase().trim();
  if (normalized.endsWith('kg')) grams = Math.round(parseFloat(normalized) * 1000);
  else if (normalized.endsWith('g')) grams = Math.round(parseFloat(normalized));
  const packPart = Number.isFinite(grams) && grams > 0 ? String(grams).padStart(3, '0') : 'CUS';
  return `MSR-${productPrefix}-${packPart}`;
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
