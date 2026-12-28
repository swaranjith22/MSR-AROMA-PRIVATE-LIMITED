'use client';

import * as React from 'react';
import Link from 'next/link';
import { History, Package, Percent, Plus, Settings2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPaiseStringINR } from '@/lib/money';
import { exportPriceListApiXlsx } from '@/lib/erp-documents';
import {
  catalogApi,
  CatalogName,
  CatalogPriceHistoryEntry,
  CatalogProduct,
  CatalogSku,
  CatalogTaxConfig,
} from '@/services/catalog-api';
import { InventoryType } from '@/types/products';
import { useErpStore } from '@/store/use-erp-store';

export function LiveProductCatalogue() {
  const user = useErpStore((s) => s.currentUser);
  const permissions = user?.permissions ?? [];
  const canCreate = permissions.includes('products:CREATE');
  const canUpdate = permissions.includes('products:UPDATE');
  const canSku = permissions.includes('skus:CREATE');
  const canUpdateSku = permissions.includes('skus:UPDATE');
  const canPrice = permissions.includes('pricing:CREATE');
  const canCreateMaster = permissions.includes('categories:CREATE') || permissions.includes('units:CREATE');
  const canCreateTax = permissions.includes('tax_configurations:CREATE');
  const canVerifyTax = permissions.includes('tax_configurations:APPROVE');

  const [products, setProducts] = React.useState<CatalogProduct[]>([]);
  const [skus, setSkus] = React.useState<CatalogSku[]>([]);
  const [productPage, setProductPage] = React.useState({ page: 1, total: 0, totalPages: 0 });
  const [units, setUnits] = React.useState<CatalogName[]>([]);
  const [categories, setCategories] = React.useState<CatalogName[]>([]);
  const [brands, setBrands] = React.useState<CatalogName[]>([]);
  const [packagingTypes, setPackagingTypes] = React.useState<CatalogName[]>([]);
  const [taxes, setTaxes] = React.useState<CatalogTaxConfig[]>([]);
  const [priceHistory, setPriceHistory] = React.useState<CatalogPriceHistoryEntry[]>([]);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);

  // Product & SKU state
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [kind, setKind] = React.useState<InventoryType>('FINISHED_GOODS');
  const [categoryId, setCategoryId] = React.useState('');
  const [brandId, setBrandId] = React.useState('');
  const [productId, setProductId] = React.useState('');
  const [unitId, setUnitId] = React.useState('');
  const [packSize, setPackSize] = React.useState('100');
  const [unitsPerCarton, setUnitsPerCarton] = React.useState('10');
  const [mrpRupees, setMrpRupees] = React.useState('50');
  const [barcode, setBarcode] = React.useState('');
  const [skuId, setSkuId] = React.useState('');
  const [priceRupees, setPriceRupees] = React.useState('45');
  const [priceReason, setPriceReason] = React.useState('Commercial price update');
  const [taxInclusive, setTaxInclusive] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [pageNumber, setPageNumber] = React.useState(1);
  const [channel, setChannel] = React.useState('DIRECT_CUSTOMER');
  const [date, setDate] = React.useState(() => new Date().toISOString().slice(0, 10));

  // Master data state
  const [newCategory, setNewCategory] = React.useState('');
  const [newBrand, setNewBrand] = React.useState('');
  const [newUnitName, setNewUnitName] = React.useState('');
  const [newUnitCode, setNewUnitCode] = React.useState('');
  const [newPackaging, setNewPackaging] = React.useState('');

  // Tax configuration state
  const [taxProductId, setTaxProductId] = React.useState('');
  const [hsnCode, setHsnCode] = React.useState('09042211');
  const [taxClassification, setTaxClassification] = React.useState('Indian Spices GST 5%');
  const [gstRate, setGstRate] = React.useState('5');
  const [cessRate, setCessRate] = React.useState('0');
  const [taxFrom, setTaxFrom] = React.useState(() => new Date().toISOString().slice(0, 10));

  const requestNumber = React.useRef(0);

  const load = React.useCallback(async () => {
    const requestId = ++requestNumber.current;
    setError('');
    try {
      const [page, skuRows, unitRows, categoryRows, brandRows, packRows, taxRows, historyRows] = await Promise.all([
        catalogApi.products({ page: pageNumber, limit: 25, search }),
        catalogApi.skus(),
        catalogApi.names('units'),
        catalogApi.names('categories'),
        catalogApi.names('brands'),
        catalogApi.names('packaging-types').catch(() => [] as CatalogName[]),
        catalogApi.taxes().catch(() => [] as CatalogTaxConfig[]),
        catalogApi.priceHistory().catch(() => [] as CatalogPriceHistoryEntry[]),
      ]);
      if (requestId !== requestNumber.current) return false;
      setProducts(page.data);
      setProductPage({ page: page.page, total: page.total, totalPages: page.totalPages });
      setSkus(skuRows);
      setUnits(unitRows);
      setCategories(categoryRows);
      setBrands(brandRows);
      setPackagingTypes(packRows);
      setTaxes(taxRows);
      setPriceHistory(historyRows);
      if (!productId && page.data.length) setProductId(page.data[0].id);
      if (!taxProductId && page.data.length) setTaxProductId(page.data[0].id);
      if (!unitId && unitRows.length) setUnitId(unitRows[0].id);
      if (!skuId && skuRows.length) setSkuId(skuRows[0].id);
      return true;
    } catch (e) {
      if (requestId === requestNumber.current) setError(e instanceof Error ? e.message : 'Unable to load the catalogue.');
      return false;
    } finally {
      if (requestId === requestNumber.current) setLoading(false);
    }
  }, [pageNumber, productId, search, skuId, taxProductId, unitId]);

  React.useEffect(() => {
    setLoading(true);
    const timeout = window.setTimeout(() => { void load(); }, search.trim() ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [load, search]);

  async function submit(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      if (!(await load())) return false;
      setNotice(success);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The request failed.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  function rupeesToPaise(val: string) {
    const cleaned = val.trim() || '0';
    if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) throw new Error('Enter valid rupee amount.');
    const [w, f = ''] = cleaned.split('.');
    return Number(w) * 100 + Number(f.padEnd(2, '0'));
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const selectStyle = 'h-10 w-full rounded-md border bg-background px-3 text-sm';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">OPERATIONS · LIVE PRODUCT MASTER</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight">Products, SKUs, Tax & Pricing</h1>
          <p className="text-sm text-muted-foreground">Manage PostgreSQL product catalogue, master attributes, HSN/GST configurations and price history.</p>
        </div>
        <Button size="sm" variant="outline" disabled={skus.length === 0} onClick={() => exportPriceListApiXlsx(skus, priceHistory)}>
          Export Price List Excel
        </Button>
      </div>
      {error && <p role="alert" className="rounded border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</p>}

      <Tabs defaultValue="catalogue">
        <TabsList className="flex h-auto flex-wrap justify-start">
          <TabsTrigger value="catalogue"><Package className="h-3.5 w-3.5 mr-1" />Products & SKUs</TabsTrigger>
          <TabsTrigger value="pricing"><History className="h-3.5 w-3.5 mr-1" />Price List & History ({priceHistory.length})</TabsTrigger>
          <TabsTrigger value="tax"><Percent className="h-3.5 w-3.5 mr-1" />Tax Configurations ({taxes.length})</TabsTrigger>
          <TabsTrigger value="masters"><Settings2 className="h-3.5 w-3.5 mr-1" />Master Configuration</TabsTrigger>
        </TabsList>

        <TabsContent value="catalogue" className="mt-4 space-y-5">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Package className="h-4 w-4" />Product Catalogue ({productPage.total})</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input aria-label="Search products" placeholder="Search products by name or code" value={search} onChange={(e) => { setPageNumber(1); setSearch(e.target.value); }} />
              {loading ? <p className="text-sm text-muted-foreground">Loading catalogue…</p> : products.length === 0 ? <p className="text-sm text-muted-foreground">No products found.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-sm">
                    <thead><tr><th className="text-left py-2">Product</th><th className="text-left">Code</th><th className="text-left">Type</th><th className="text-left">Status</th><th className="text-left">Actions</th></tr></thead>
                    <tbody>
                      {products.map((p) => (
                        <tr className="border-t" key={p.id}>
                          <td className="py-3 font-medium">
                            <Link href={`/products/${p.id}`} className="text-primary hover:underline">{p.name}</Link>
                          </td>
                          <td className="font-mono text-xs">{p.code}</td>
                          <td>{p.kind.replaceAll('_', ' ')}</td>
                          <td><Badge variant={p.active ? 'success' : 'secondary'}>{p.active ? 'Active' : 'Inactive'}</Badge></td>
                          <td className="space-x-1">
                            <Button size="sm" variant="outline" asChild><Link href={`/products/${p.id}`}>Details</Link></Button>
                            {canUpdate && (
                              <>
                                <Button size="sm" variant="outline" disabled={busy} onClick={() => { const value = window.prompt('Product name', p.name); if (value?.trim()) void submit(() => catalogApi.updateProduct(p.id, { version: p.version, name: value.trim() }), 'Product updated.'); }}>Edit</Button>
                                <Button size="sm" variant="ghost" disabled={busy} onClick={() => { if (window.confirm(`${p.active ? 'Deactivate' : 'Activate'} ${p.name}?`)) void submit(() => catalogApi.updateProduct(p.id, { version: p.version, active: !p.active }), 'Product status updated.'); }}>{p.active ? 'Deactivate' : 'Activate'}</Button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Showing {products.length} of {productPage.total} products.</p>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" disabled={loading || pageNumber <= 1} onClick={() => setPageNumber((value) => value - 1)}>Previous</Button>
                  <span className="text-xs text-muted-foreground">Page {productPage.page} of {Math.max(productPage.totalPages, 1)}</span>
                  <Button size="sm" variant="outline" disabled={loading || pageNumber >= productPage.totalPages} onClick={() => setPageNumber((value) => value + 1)}>Next</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">SKU Master ({skus.length})</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead><tr><th className="text-left py-2">SKU</th><th className="text-left">Product</th><th className="text-left">Pack</th><th className="text-left">Barcode</th><th className="text-left">MRP</th><th className="text-left">Status</th><th className="text-left">Actions</th></tr></thead>
                <tbody>
                  {skus.map((s) => (
                    <tr className="border-t" key={s.id}>
                      <td className="py-3 font-mono text-xs">{s.code}</td>
                      <td>{s.product.name}</td>
                      <td>{s.packSize}</td>
                      <td className="font-mono text-xs">{s.barcode || '—'}</td>
                      <td className="tabular-nums">{formatPaiseStringINR(s.mrpPaise)}</td>
                      <td><Badge variant={s.active ? 'success' : 'secondary'}>{s.active ? 'Active' : 'Inactive'}</Badge></td>
                      <td className="space-x-1">
                        {canUpdateSku && (
                          <>
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => {
                              const mrpVal = window.prompt('New MRP in rupees', (Number(s.mrpPaise) / 100).toFixed(2));
                              if (mrpVal !== null) {
                                try {
                                  const paise = rupeesToPaise(mrpVal);
                                  void submit(() => catalogApi.updateSku(s.id, { version: s.version, mrpPaise: paise }), 'SKU MRP updated.');
                                } catch (err) { setError(err instanceof Error ? err.message : 'Invalid MRP'); }
                              }
                            }}>Update MRP</Button>
                            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void submit(() => catalogApi.updateSku(s.id, { version: s.version, active: !s.active }), 'SKU status updated.')}>{s.active ? 'Deactivate' : 'Activate'}</Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!loading && !skus.length && <p className="py-3 text-sm text-muted-foreground">No SKUs found.</p>}
            </CardContent>
          </Card>

          {canCreate && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Plus className="h-4 w-4" />Add Product</CardTitle></CardHeader>
              <CardContent>
                <form className="grid gap-3 md:grid-cols-3" onSubmit={(e) => {
                  e.preventDefault();
                  void submit(() => catalogApi.createProduct({
                    name: name.trim(),
                    kind,
                    description: description.trim(),
                    ...(categoryId ? { categoryId } : {}),
                    ...(brandId ? { brandId } : {}),
                  }), 'Product saved.').then((ok) => { if (ok) { setName(''); setDescription(''); } });
                }}>
                  <div><Label htmlFor="product-name">Name *</Label><Input id="product-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div><Label htmlFor="kind">Inventory type</Label><select id="kind" className={selectStyle} value={kind} onChange={(e) => setKind(e.target.value as InventoryType)}><option value="FINISHED_GOODS">Finished goods</option><option value="RAW_MATERIAL">Raw material</option><option value="PACKAGING_MATERIAL">Packaging material</option></select></div>
                  <div><Label htmlFor="category">Category</Label><select id="category" className={selectStyle} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}><option value="">None</option>{categories.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
                  <div><Label htmlFor="brand">Brand</Label><select id="brand" className={selectStyle} value={brandId} onChange={(e) => setBrandId(e.target.value)}><option value="">None</option>{brands.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
                  <div className="md:col-span-2"><Label htmlFor="product-desc">Description</Label><Input id="product-desc" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
                  <div><Button disabled={busy || !name.trim()}>Save Product</Button></div>
                </form>
              </CardContent>
            </Card>
          )}

          {canSku && (
            <Card>
              <CardHeader><CardTitle className="text-base">Add SKU Variant</CardTitle></CardHeader>
              <CardContent>
                <form className="grid gap-3 md:grid-cols-3" onSubmit={(e) => {
                  e.preventDefault();
                  try {
                    const mrpPaise = rupeesToPaise(mrpRupees);
                    void submit(() => catalogApi.createSku(productId, {
                      unitId,
                      packSize,
                      unitsPerCarton: Number(unitsPerCarton) || 1,
                      mrpPaise,
                      ...(barcode.trim() ? { barcode: barcode.trim() } : {}),
                    }), 'SKU saved.');
                  } catch (err) { setError(err instanceof Error ? err.message : 'Invalid MRP'); }
                }}>
                  <div><Label htmlFor="sku-product">Product *</Label><select id="sku-product" className={selectStyle} required value={productId} onChange={(e) => setProductId(e.target.value)}><option value="">Select</option>{products.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
                  <div><Label htmlFor="pack">Pack size *</Label><Input id="pack" required value={packSize} onChange={(e) => setPackSize(e.target.value)} /></div>
                  <div><Label htmlFor="unit">Unit *</Label><select id="unit" className={selectStyle} required value={unitId} onChange={(e) => setUnitId(e.target.value)}><option value="">Select</option>{units.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name} ({x.code})</option>)}</select></div>
                  <div><Label htmlFor="mrp-rs">MRP (₹) *</Label><Input id="mrp-rs" required value={mrpRupees} onChange={(e) => setMrpRupees(e.target.value)} /></div>
                  <div><Label htmlFor="carton-units">Units per carton</Label><Input id="carton-units" type="number" min="1" value={unitsPerCarton} onChange={(e) => setUnitsPerCarton(e.target.value)} /></div>
                  <div><Label htmlFor="sku-barcode">Barcode</Label><Input id="sku-barcode" value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="Optional EAN-13" /></div>
                  <div><Button disabled={busy || !productId || !unitId}>Save SKU</Button></div>
                </form>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="pricing" className="mt-4 space-y-5">
          {canPrice && (
            <Card>
              <CardHeader><CardTitle className="text-base">Update / Set Effective-Dated Price</CardTitle></CardHeader>
              <CardContent>
                <form className="grid gap-3 md:grid-cols-3" onSubmit={(e) => {
                  e.preventDefault();
                  try {
                    const pricePaise = rupeesToPaise(priceRupees);
                    void submit(() => catalogApi.setPrice({
                      skuId,
                      channel,
                      minimumQuantity: '1',
                      pricePaise,
                      effectiveFrom: date,
                      taxInclusive,
                      reason: priceReason.trim() || 'Price update',
                    }), 'Price list entry and price history recorded.');
                  } catch (err) { setError(err instanceof Error ? err.message : 'Invalid price'); }
                }}>
                  <div><Label htmlFor="price-sku">SKU *</Label><select id="price-sku" className={selectStyle} required value={skuId} onChange={(e) => setSkuId(e.target.value)}><option value="">Select</option>{skus.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.product.name} ({x.packSize})</option>)}</select></div>
                  <div><Label htmlFor="channel">Pricing Channel</Label><select id="channel" className={selectStyle} value={channel} onChange={(e) => setChannel(e.target.value)}>{['DIRECT_CUSTOMER', 'SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER'].map((x) => <option key={x} value={x}>{x.replaceAll('_', ' ')}</option>)}</select></div>
                  <div><Label htmlFor="price-rs">Price (₹) *</Label><Input id="price-rs" value={priceRupees} onChange={(e) => setPriceRupees(e.target.value)} required /></div>
                  <div><Label htmlFor="price-date">Effective From *</Label><Input id="price-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
                  <div><Label htmlFor="price-reason">Change Reason *</Label><Input id="price-reason" required value={priceReason} onChange={(e) => setPriceReason(e.target.value)} /></div>
                  <label className="flex items-center gap-2 pt-6 text-sm">
                    <input type="checkbox" checked={taxInclusive} onChange={(e) => setTaxInclusive(e.target.checked)} />
                    Price includes GST
                  </label>
                  <div><Button disabled={busy || !skuId}>Save Price Update</Button></div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Price Update History Audit Trail</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Updated At', 'SKU', 'Product', 'Channel', 'Previous', 'New Price', 'Effective From', 'Updated By', 'Reason'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {priceHistory.length === 0 ? (
                    <tr><td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">No price updates recorded yet.</td></tr>
                  ) : priceHistory.map((row) => (
                    <tr key={row.id} className="border-t">
                      <td className="px-3 py-3">{new Date(row.changedAt).toLocaleString('en-IN')}</td>
                      <td className="px-3 py-3 font-mono">{row.sku.code}</td>
                      <td className="px-3 py-3">{row.sku.product.name}</td>
                      <td className="px-3 py-3">{row.priceList.channel.replaceAll('_', ' ')}</td>
                      <td className="px-3 py-3 tabular-nums">{row.previousPaise ? formatPaiseStringINR(row.previousPaise) : 'Initial'}</td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{formatPaiseStringINR(row.newPaise)}</td>
                      <td className="px-3 py-3">{new Date(row.priceList.effectiveFrom).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">{row.changedBy.name}</td>
                      <td className="px-3 py-3">{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tax" className="mt-4 space-y-5">
          {canCreateTax && (
            <Card>
              <CardHeader><CardTitle className="text-base">Configure Product HSN & GST</CardTitle></CardHeader>
              <CardContent>
                <form className="grid gap-3 md:grid-cols-3" onSubmit={(e) => {
                  e.preventDefault();
                  const totalNum = Number(gstRate);
                  const half = (totalNum / 2).toFixed(4).replace(/\.?0+$/, '');
                  const gstStr = totalNum.toFixed(4).replace(/\.?0+$/, '');
                  void submit(() => catalogApi.createTax({
                    productId: taxProductId,
                    hsnCode: hsnCode.trim(),
                    classification: taxClassification.trim(),
                    gstRate: gstStr,
                    cgstRate: half,
                    sgstRate: half,
                    igstRate: gstStr,
                    cessRate: cessRate.trim() || '0',
                    effectiveFrom: taxFrom,
                  }), 'Tax configuration created (awaiting CA/second-user verification).');
                }}>
                  <div><Label>Product *</Label><select className={selectStyle} required value={taxProductId} onChange={(e) => setTaxProductId(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}</select></div>
                  <div><Label>HSN Code *</Label><Input required value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} /></div>
                  <div><Label>Tax Classification *</Label><Input required value={taxClassification} onChange={(e) => setTaxClassification(e.target.value)} /></div>
                  <div><Label>Total GST Rate (%) *</Label><Input type="number" step="0.01" min="0" max="100" required value={gstRate} onChange={(e) => setGstRate(e.target.value)} /></div>
                  <div><Label>Cess Rate (%)</Label><Input type="number" step="0.01" min="0" max="100" value={cessRate} onChange={(e) => setCessRate(e.target.value)} /></div>
                  <div><Label>Effective From *</Label><Input type="date" required value={taxFrom} onChange={(e) => setTaxFrom(e.target.value)} /></div>
                  <div><Button disabled={busy || !taxProductId}>Save Tax Configuration</Button></div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Product Tax Registry</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-xs">
                <thead className="bg-muted/40">
                  <tr>{['Product', 'HSN', 'Classification', 'GST %', 'CGST/SGST %', 'Effective From', 'Verification', 'Action'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {taxes.length === 0 ? (
                    <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">No tax configurations saved yet.</td></tr>
                  ) : taxes.map((t) => (
                    <tr key={t.id} className="border-t">
                      <td className="px-3 py-3">{productMap.get(t.productId)?.name ?? t.productId.slice(0, 8)}</td>
                      <td className="px-3 py-3 font-mono">{t.hsnCode}</td>
                      <td className="px-3 py-3">{t.classification}</td>
                      <td className="px-3 py-3 tabular-nums">{t.gstRate}%</td>
                      <td className="px-3 py-3 tabular-nums">{t.cgstRate}% + {t.sgstRate}%</td>
                      <td className="px-3 py-3">{new Date(t.effectiveFrom).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-3">
                        <Badge variant={t.verifiedAt ? 'success' : 'warning'}>
                          {t.verifiedAt ? 'Verified' : 'Pending Verification'}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        {!t.verifiedAt && canVerifyTax && t.createdById !== user?.id && (
                          <Button size="sm" disabled={busy} onClick={() => void submit(() => catalogApi.verifyTax(t.id), 'Tax configuration verified.')}>
                            Verify
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="masters" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Categories ({categories.length})</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canCreateMaster && (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void submit(() => catalogApi.createName('categories', newCategory), 'Category created.').then((ok) => ok && setNewCategory('')); }}>
                    <Input placeholder="Category name" required value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
                    <Button type="submit" disabled={busy}>Add</Button>
                  </form>
                )}
                <div className="flex flex-wrap gap-1.5">{categories.map((c) => <Badge key={c.id} variant="outline">{c.name}</Badge>)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Brands ({brands.length})</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canCreateMaster && (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void submit(() => catalogApi.createName('brands', newBrand), 'Brand created.').then((ok) => ok && setNewBrand('')); }}>
                    <Input placeholder="Brand name" required value={newBrand} onChange={(e) => setNewBrand(e.target.value)} />
                    <Button type="submit" disabled={busy}>Add</Button>
                  </form>
                )}
                <div className="flex flex-wrap gap-1.5">{brands.map((b) => <Badge key={b.id} variant="outline">{b.name}</Badge>)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Units of Measurement ({units.length})</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canCreateMaster && (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void submit(() => catalogApi.createUnit(newUnitName, newUnitCode), 'Unit created.').then((ok) => { if (ok) { setNewUnitName(''); setNewUnitCode(''); } }); }}>
                    <Input placeholder="Unit name (Grams)" required value={newUnitName} onChange={(e) => setNewUnitName(e.target.value)} />
                    <Input className="w-28" placeholder="Code (G)" required value={newUnitCode} onChange={(e) => setNewUnitCode(e.target.value)} />
                    <Button type="submit" disabled={busy}>Add</Button>
                  </form>
                )}
                <div className="flex flex-wrap gap-1.5">{units.map((u) => <Badge key={u.id} variant="outline">{u.name} ({u.code})</Badge>)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Packaging Types ({packagingTypes.length})</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canCreateMaster && (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void submit(() => catalogApi.createName('packaging-types', newPackaging), 'Packaging type created.').then((ok) => ok && setNewPackaging('')); }}>
                    <Input placeholder="Packaging type (e.g. Laminated Pouch)" required value={newPackaging} onChange={(e) => setNewPackaging(e.target.value)} />
                    <Button type="submit" disabled={busy}>Add</Button>
                  </form>
                )}
                <div className="flex flex-wrap gap-1.5">{packagingTypes.map((p) => <Badge key={p.id} variant="outline">{p.name}</Badge>)}</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
