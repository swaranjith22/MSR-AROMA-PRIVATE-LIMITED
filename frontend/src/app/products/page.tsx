'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Boxes,
  DollarSign,
  Download,
  Grid3X3,
  History,
  LayoutList,
  Package,
  Plus,
  Search,
  Upload,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { exportProductCatalogue, downloadProductImportTemplate } from '@/lib/excel-products';
import { formatPaiseINR } from '@/lib/money';
import { getAvailableStock, getSkuStockStatus } from '@/services/product.service';
import { useErpStore } from '@/store/use-erp-store';
import { PRODUCT_CATEGORIES } from '@/data/mock-products-data';
import { InventoryType, ProductRecord, SkuRecord } from '@/types/products';
import { LiveProductCatalogue } from '@/components/products/live-product-catalogue';

type ViewMode = 'table' | 'grid' | 'sku';

const EMPTY_PRODUCT: Omit<ProductRecord, 'id' | 'createdAt' | 'updatedAt' | 'transactionHistoryCount'> = {
  code: '',
  name: '',
  brand: 'MSR AROMA',
  category: 'Ground Spices',
  inventoryType: 'FINISHED_GOODS',
  description: '',
  imagePlaceholder: 'Branded placeholder',
  status: 'Active',
  tax: {
    hsnCode: '',
    gstClassification: 'Demo tax setting - unverified',
    gstRate: 0,
    pricingMode: 'Tax Exclusive',
    effectiveDate: '2026-12-24',
    status: 'Demo - CA Confirmation Required',
  },
};

function ProductPrototypePage() {
  const currentUser = useErpStore((s) => s.currentUser);
  const products = useErpStore((s) => s.products);
  const skus = useErpStore((s) => s.skus);
  const stock = useErpStore((s) => s.productStock);
  const addProduct = useErpStore((s) => s.addProduct);
  const toggleProductStatus = useErpStore((s) => s.toggleProductStatus);
  const pushToast = useErpStore((s) => s.pushToast);

  const role = currentUser?.role ?? 'SUPER_ADMIN';
  const canManage = role === 'SUPER_ADMIN' || role === 'ADMIN';
  const canSeeCost = role === 'SUPER_ADMIN' || role === 'ADMIN';

  const [viewMode, setViewMode] = React.useState<ViewMode>('table');
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState('All');
  const [inventoryType, setInventoryType] = React.useState<'All' | InventoryType>('All');
  const [status, setStatus] = React.useState<'All' | 'Active' | 'Inactive'>('All');
  const [wizardOpen, setWizardOpen] = React.useState(false);
  const [step, setStep] = React.useState(1);
  const [draft, setDraft] = React.useState(EMPTY_PRODUCT);

  const productSkus = React.useCallback(
    (productId: string) => skus.filter((sku) => sku.productId === productId),
    [skus]
  );
  const productStockUnits = (productId: string) =>
    productSkus(productId).reduce((total, sku) => total + getAvailableStock(sku.id, stock), 0);

  const filteredProducts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchingSkus = productSkus(product.id);
      if (category !== 'All' && product.category !== category) return false;
      if (inventoryType !== 'All' && product.inventoryType !== inventoryType) return false;
      if (status !== 'All' && product.status !== status) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.code.toLowerCase().includes(q) ||
        matchingSkus.some((sku) => sku.code.toLowerCase().includes(q) || sku.barcode.toLowerCase().includes(q))
      );
    });
  }, [category, inventoryType, productSkus, products, search, status]);

  const totalStock = skus.reduce((total, sku) => total + getAvailableStock(sku.id, stock), 0);
  const inventoryValue = skus.reduce(
    (total, sku) => total + getAvailableStock(sku.id, stock) * sku.sellingPricePaise,
    0
  );
  const lowStockItems = skus.filter((sku) => getSkuStockStatus(sku, stock) === 'Low Stock').length;
  const outOfStockItems = skus.filter((sku) => getSkuStockStatus(sku, stock) === 'Out of Stock').length;

  const saveProduct = () => {
    if (!draft.name.trim() || !draft.code.trim()) {
      pushToast('Validation required', 'Product name and product code are required.', 'warning');
      return;
    }
    const result = addProduct({
      ...draft,
      id: `prd-${Date.now()}`,
      transactionHistoryCount: 0,
      createdAt: '2026-12-24',
      updatedAt: '2026-12-24',
      imagePlaceholder: 'Branded placeholder',
    });
    if (!result.ok) {
      pushToast('Unable to save', result.error, 'warning');
      return;
    }
    pushToast('Product saved', `${draft.name} was added to the demo catalogue.`, 'success');
    setDraft(EMPTY_PRODUCT);
    setStep(1);
    setWizardOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="outline">OPERATIONS</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight">Products &amp; SKU</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your product catalogue, pack sizes, pricing and stock availability.
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setWizardOpen(true)}><Plus className="h-4 w-4" />Add Product</Button>
            <Button size="sm" variant="outline" asChild><Link href="/products/skus"><Plus className="h-4 w-4" />Add SKU</Link></Button>
            <Button size="sm" variant="outline" onClick={downloadProductImportTemplate}><Upload className="h-4 w-4" />Import Products</Button>
            <Button size="sm" variant="outline" onClick={() => exportProductCatalogue(filteredProducts, skus)}><Download className="h-4 w-4" />Export Excel</Button>
            <Button size="sm" variant="outline" asChild><Link href="/products/pricing"><DollarSign className="h-4 w-4" />Price Management</Link></Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {([
          ['Total Products', products.length, Package],
          ['Total SKUs', skus.length, Boxes],
          ['Active SKUs', skus.filter((sku) => sku.status === 'Active').length, LayoutList],
          ['Stock Units', totalStock.toLocaleString('en-IN'), Warehouse],
          ['Inventory Value', formatPaiseINR(inventoryValue), DollarSign],
          ['Low Stock Items', lowStockItems, BarChart3],
          ['Out of Stock Items', outOfStockItems, BarChart3],
          ['Inactive Products', products.filter((product) => product.status === 'Inactive').length, Package],
        ] as Array<[string, string | number, LucideIcon]>).map(([label, value, Icon]) => (
          <Card key={String(label)}>
            <CardContent className="flex items-center justify-between p-4">
              <div><p className="text-xs text-muted-foreground">{String(label)}</p><p className="mt-1 text-lg font-bold">{String(value)}</p></div>
              <Icon className="h-5 w-5 text-primary" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-base">Product Catalogue</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={viewMode === 'table' ? 'default' : 'outline'} onClick={() => setViewMode('table')}><LayoutList className="h-4 w-4" />Table</Button>
              <Button size="sm" variant={viewMode === 'grid' ? 'default' : 'outline'} onClick={() => setViewMode('grid')}><Grid3X3 className="h-4 w-4" />Grid</Button>
              <Button size="sm" variant={viewMode === 'sku' ? 'default' : 'outline'} onClick={() => setViewMode('sku')}><Boxes className="h-4 w-4" />SKU Master</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 md:grid-cols-4">
            <div className="relative md:col-span-1"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, SKU code or barcode" /></div>
            <Select value={category} onValueChange={setCategory}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All">All categories</SelectItem>{PRODUCT_CATEGORIES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
            <Select value={inventoryType} onValueChange={(v) => setInventoryType(v as 'All' | InventoryType)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All">All inventory types</SelectItem><SelectItem value="RAW_MATERIAL">Raw material</SelectItem><SelectItem value="FINISHED_GOODS">Finished goods</SelectItem><SelectItem value="PACKAGING_MATERIAL">Packaging material</SelectItem></SelectContent></Select>
            <Select value={status} onValueChange={(v) => setStatus(v as 'All' | 'Active' | 'Inactive')}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All">All statuses</SelectItem><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select>
          </div>

          {viewMode === 'table' && (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full min-w-[1050px] text-xs">
                <thead className="bg-muted/40"><tr>{['Product','Code','Category','Inventory','SKUs','Pack sizes','Price range','Stock','Status','Actions'].map((h) => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {filteredProducts.map((product) => {
                    const matching = productSkus(product.id);
                    const prices = matching.map((sku) => sku.mrpPaise);
                    return (
                      <tr key={product.id} className="border-t">
                        <td className="px-3 py-3"><div className="font-medium">{product.name}</div><div className="text-[11px] text-muted-foreground">{product.brand}</div></td>
                        <td className="px-3 py-3 font-mono">{product.code}</td>
                        <td className="px-3 py-3">{product.category}</td>
                        <td className="px-3 py-3">{product.inventoryType.replaceAll('_', ' ')}</td>
                        <td className="px-3 py-3">{matching.length}</td>
                        <td className="px-3 py-3">{matching.map((sku) => sku.packSize).join(', ')}</td>
                        <td className="px-3 py-3">{prices.length ? `${formatPaiseINR(Math.min(...prices))} - ${formatPaiseINR(Math.max(...prices))}` : '—'}</td>
                        <td className="px-3 py-3">{productStockUnits(product.id).toLocaleString('en-IN')} units</td>
                        <td className="px-3 py-3"><Badge variant={product.status === 'Active' ? 'success' : 'secondary'}>{product.status}</Badge></td>
                        <td className="px-3 py-3"><div className="flex gap-1"><Button size="sm" variant="outline" asChild><Link href={`/products/${product.id}`}>View</Link></Button>{canManage && <Button size="sm" variant="ghost" onClick={() => toggleProductStatus(product.id)}>{product.status === 'Active' ? 'Deactivate' : 'Activate'}</Button>}</div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {viewMode === 'grid' && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const matching = productSkus(product.id);
                const prices = matching.map((sku) => sku.mrpPaise);
                return (
                  <Card key={product.id} className="overflow-hidden">
                    <div className="flex h-24 items-center justify-center bg-gradient-to-br from-primary/10 to-primary/2 text-xs text-primary">Designated placeholder · {product.name}</div>
                    <CardContent className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{product.name}</h3><p className="text-xs text-muted-foreground">{product.category} · {product.code}</p></div><Badge variant={product.status === 'Active' ? 'success' : 'secondary'}>{product.status}</Badge></div>
                      <p className="text-xs">Packs: {matching.map((sku) => sku.packSize).join(', ') || 'Not configured'}</p>
                      <p className="text-xs">{prices.length ? `${formatPaiseINR(Math.min(...prices))} - ${formatPaiseINR(Math.max(...prices))}` : 'No pricing'}</p>
                      <div className="flex gap-2"><Button size="sm" variant="outline" asChild><Link href={`/products/${product.id}`}>View Product</Link></Button>{canManage && <Button size="sm" variant="ghost" asChild><Link href="/products/pricing">Manage Prices</Link></Button>}</div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {viewMode === 'sku' && (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full min-w-[900px] text-xs">
                <thead className="bg-muted/40"><tr>{['SKU','Product','Pack','Barcode','Unit','MRP','Selling','Available','Status','Actions'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
                <tbody>{skus.map((sku) => {
                  const product = products.find((item) => item.id === sku.productId);
                  const status = getSkuStockStatus(sku, stock);
                  return <tr key={sku.id} className="border-t"><td className="px-3 py-3 font-mono">{sku.code}</td><td className="px-3 py-3">{product?.name}</td><td className="px-3 py-3">{sku.packSize}</td><td className="px-3 py-3 font-mono">{sku.barcode}</td><td className="px-3 py-3">{sku.unitOfSale}</td><td className="px-3 py-3">{canSeeCost ? formatPaiseINR(sku.mrpPaise) : 'Restricted'}</td><td className="px-3 py-3">{canSeeCost ? formatPaiseINR(sku.sellingPricePaise) : 'Authorized price only'}</td><td className="px-3 py-3">{getAvailableStock(sku.id, stock)}</td><td className="px-3 py-3"><Badge variant={status === 'In Stock' ? 'success' : 'warning'}>{status}</Badge></td><td className="px-3 py-3"><Button size="sm" variant="outline" asChild><Link href={`/products/${sku.productId}`}>View</Link></Button></td></tr>;
                })}</tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Add Product — Step {step} of 6</DialogTitle><DialogDescription>Demo product registration wizard. Tax values remain marked for CA confirmation.</DialogDescription></DialogHeader>
          {step === 1 && <div className="grid gap-3 sm:grid-cols-2"><div><Label>Product name</Label><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div><div><Label>Product code</Label><Input value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} /></div><div><Label>Brand</Label><Input value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} /></div><div><Label>Category</Label><Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PRODUCT_CATEGORIES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div><div><Label>Inventory type</Label><Select value={draft.inventoryType} onValueChange={(v) => setDraft({ ...draft, inventoryType: v as InventoryType })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="RAW_MATERIAL">Raw material</SelectItem><SelectItem value="FINISHED_GOODS">Finished goods</SelectItem><SelectItem value="PACKAGING_MATERIAL">Packaging material</SelectItem></SelectContent></Select></div><div><Label>Status</Label><Select value={draft.status} onValueChange={(v) => setDraft({ ...draft, status: v as 'Active' | 'Inactive' })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select></div><div className="sm:col-span-2"><Label>Description</Label><Input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div></div>}
          {step === 2 && <div className="grid gap-3 sm:grid-cols-2"><div><Label>HSN code</Label><Input value={draft.tax.hsnCode} onChange={(e) => setDraft({ ...draft, tax: { ...draft.tax, hsnCode: e.target.value } })} /></div><div><Label>GST rate (%)</Label><Input type="number" value={draft.tax.gstRate} onChange={(e) => setDraft({ ...draft, tax: { ...draft.tax, gstRate: Number(e.target.value) } })} /></div><div className="sm:col-span-2"><p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">Demo tax settings are intentionally unverified. GST classification and HSN require CA confirmation before production use.</p></div></div>}
          {step > 2 && step < 6 && <div className="rounded-md border p-4 text-sm text-muted-foreground">Prototype registration preview. Applicable fields for the selected inventory type appear here before review. Save from Step 6 creates the product master record.</div>}
          {step === 6 && <div className="space-y-2 rounded-md border p-4 text-sm"><p><strong>{draft.name || 'Unnamed product'}</strong> · {draft.code || 'No code'}</p><p>{draft.brand} · {draft.category} · {draft.inventoryType.replaceAll('_', ' ')}</p><p className="text-muted-foreground">{draft.description || 'No description'}</p><Badge variant="warning">{draft.tax.status}</Badge></div>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setWizardOpen(false)}>Cancel</Button>
            {step > 1 && <Button variant="outline" onClick={() => setStep((v) => v - 1)}>Previous</Button>}
            {step < 6 ? <Button onClick={() => setStep((v) => v + 1)}>Next</Button> : <Button onClick={saveProduct}>Save Product</Button>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ProductsPage() {
  void ProductPrototypePage;
  return <LiveProductCatalogue />;
}
