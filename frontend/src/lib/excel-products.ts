import * as XLSX from 'xlsx';
import { formatPaiseINR } from '@/lib/money';
import { ProductRecord, SkuRecord } from '@/types/products';

function downloadWorkbook(filename: string, rows: Record<string, unknown>[], sheetName: string) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, filename);
}

export function exportProductCatalogue(products: ProductRecord[], skus: SkuRecord[]) {
  downloadWorkbook(
    'MSR-AROMA-Product-Catalogue.xlsx',
    products.map((product) => ({
      'Product Code': product.code,
      'Product Name': product.name,
      Brand: product.brand,
      Category: product.category,
      'Inventory Type': product.inventoryType,
      'SKU Count': skus.filter((sku) => sku.productId === product.id).length,
      Status: product.status,
    })),
    'Products'
  );
}

export function exportSkuMaster(skus: SkuRecord[], products: ProductRecord[]) {
  downloadWorkbook(
    'MSR-AROMA-SKU-Master.xlsx',
    skus.map((sku) => ({
      'SKU Code': sku.code,
      Product: products.find((product) => product.id === sku.productId)?.name ?? '',
      'Pack Size': sku.packSize,
      Barcode: sku.barcode,
      Unit: sku.unitOfSale,
      MRP: formatPaiseINR(sku.mrpPaise),
      'Selling Price': formatPaiseINR(sku.sellingPricePaise),
      'Distributor Price': formatPaiseINR(sku.distributorPricePaise),
      Status: sku.status,
    })),
    'SKU Master'
  );
}

export function downloadProductImportTemplate() {
  downloadWorkbook(
    'MSR-AROMA-Product-Import-Template.xlsx',
    [{
      'Product Name': 'Sample Product',
      'Product Code': 'MSR-SMP',
      Brand: 'MSR AROMA',
      Category: 'Ground Spices',
      'Inventory Type': 'FINISHED_GOODS',
      'Pack Size': '100g',
      'SKU Code': 'MSR-SMP-100',
      Barcode: 'DEMO-SAMPLE-100',
      MRP: '50.00',
      'Selling Price': '45.00',
    }],
    'Import Template'
  );
}
