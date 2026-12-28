'use client';

import * as React from 'react';
import { Package, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { catalogApi, CatalogName, CatalogProduct, CatalogSku } from '@/services/catalog-api';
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
  const [products, setProducts] = React.useState<CatalogProduct[]>([]);
  const [skus, setSkus] = React.useState<CatalogSku[]>([]);
  const [productPage, setProductPage] = React.useState({ page: 1, total: 0, totalPages: 0 });
  const [units, setUnits] = React.useState<CatalogName[]>([]);
  const [categories, setCategories] = React.useState<CatalogName[]>([]);
  const [brands, setBrands] = React.useState<CatalogName[]>([]);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [name, setName] = React.useState('');
  const [kind, setKind] = React.useState<InventoryType>('FINISHED_GOODS');
  const [categoryId, setCategoryId] = React.useState('');
  const [brandId, setBrandId] = React.useState('');
  const [productId, setProductId] = React.useState('');
  const [unitId, setUnitId] = React.useState('');
  const [packSize, setPackSize] = React.useState('100');
  const [mrp, setMrp] = React.useState('0');
  const [skuId, setSkuId] = React.useState('');
  const [price, setPrice] = React.useState('0');
  const [search, setSearch] = React.useState('');
  const [pageNumber, setPageNumber] = React.useState(1);
  const [channel, setChannel] = React.useState('DIRECT_CUSTOMER');
  const [date, setDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const requestNumber = React.useRef(0);

  const load = React.useCallback(async () => {
    const requestId = ++requestNumber.current;
    setError('');
    try {
      const [page, skuRows, unitRows, categoryRows, brandRows] = await Promise.all([
        catalogApi.products({ page: pageNumber, limit: 25, search }),
        catalogApi.skus(),
        catalogApi.names('units'),
        catalogApi.names('categories'),
        catalogApi.names('brands'),
      ]);
      if (requestId !== requestNumber.current) return false;
      setProducts(page.data);
      setProductPage({ page: page.page, total: page.total, totalPages: page.totalPages });
      setSkus(skuRows);
      setUnits(unitRows);
      setCategories(categoryRows);
      setBrands(brandRows);
      return true;
    } catch (e) {
      if (requestId === requestNumber.current) setError(e instanceof Error ? e.message : 'Unable to load the catalogue.');
      return false;
    } finally {
      if (requestId === requestNumber.current) setLoading(false);
    }
  }, [pageNumber, search]);
  React.useEffect(() => {
    setLoading(true);
    const timeout = window.setTimeout(() => { void load(); }, search.trim() ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [load, search]);
  async function submit(action: () => Promise<unknown>, success: string) {
    setBusy(true); setError(''); setNotice('');
    try { await action(); if (!(await load())) return false; setNotice(success); return true; }
    catch (e) { setError(e instanceof Error ? e.message : 'The request failed.'); return false; }
    finally { setBusy(false); }
  }
  const selectStyle = 'h-10 w-full rounded-md border bg-background px-3 text-sm';
  return <div className="space-y-5">
    <div><Badge variant="outline">OPERATIONS</Badge><h1 className="mt-2 font-heading text-2xl font-bold tracking-tight">Products &amp; SKU</h1><p className="text-sm text-muted-foreground">Manage your product catalogue, pack sizes and pricing.</p></div>
    {error && <p role="alert" className="rounded border border-red-300 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded border p-3 text-sm">{notice}</p>}
    <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Package className="h-4 w-4" />Product Catalogue</CardTitle></CardHeader><CardContent className="space-y-3">
      <Input aria-label="Search products" placeholder="Search products" value={search} onChange={(e) => { setPageNumber(1); setSearch(e.target.value); }} />
      {loading ? <p>Loading catalogue…</p> : products.length === 0 ? <p>No products found.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-sm"><thead><tr><th className="text-left">Product</th><th className="text-left">Code</th><th className="text-left">Type</th><th className="text-left">Status</th><th>Actions</th></tr></thead><tbody>{products.map((p) => <tr className="border-t" key={p.id}><td className="py-3">{p.name}</td><td>{p.code}</td><td>{p.kind.replaceAll('_', ' ')}</td><td>{p.active ? 'Active' : 'Inactive'}</td><td className="space-x-1">{canUpdate && <><Button size="sm" variant="outline" disabled={busy} onClick={() => { const value = window.prompt('Product name', p.name); if (value?.trim()) void submit(() => catalogApi.updateProduct(p.id, { version: p.version, name: value.trim() }), 'Product updated.'); }}>Edit</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => { if (window.confirm(`${p.active ? 'Deactivate' : 'Activate'} ${p.name}?`)) void submit(() => catalogApi.updateProduct(p.id, { version: p.version, active: !p.active }), 'Product status updated.'); }}>{p.active ? 'Deactivate' : 'Activate'}</Button></>}</td></tr>)}</tbody></table></div>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Showing {products.length} of {productPage.total} products. Stock balances are managed separately.</p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={loading || pageNumber <= 1} onClick={() => setPageNumber((value) => value - 1)}>Previous</Button>
          <span className="text-xs text-muted-foreground">Page {productPage.page} of {Math.max(productPage.totalPages, 1)}</span>
          <Button size="sm" variant="outline" disabled={loading || pageNumber >= productPage.totalPages} onClick={() => setPageNumber((value) => value + 1)}>Next</Button>
        </div>
      </div>
    </CardContent></Card>
    <Card><CardHeader><CardTitle className="text-base">SKU Master</CardTitle></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-sm"><thead><tr><th className="text-left">SKU</th><th className="text-left">Product</th><th className="text-left">Pack</th><th className="text-left">MRP (paise)</th><th className="text-left">Status</th><th>Actions</th></tr></thead><tbody>{skus.map((s) => <tr className="border-t" key={s.id}><td className="py-3">{s.code}</td><td>{s.product.name}</td><td>{s.packSize}</td><td>{s.mrpPaise}</td><td>{s.active ? 'Active' : 'Inactive'}</td><td className="space-x-1">{canUpdateSku && <><Button size="sm" variant="outline" disabled={busy} onClick={() => { const value = window.prompt('MRP in paise', s.mrpPaise); if (value !== null && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))) void submit(() => catalogApi.updateSku(s.id, { version: s.version, mrpPaise: Number(value) }), 'SKU updated.'); }}>Edit</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => { if (window.confirm(`${s.active ? 'Deactivate' : 'Activate'} ${s.code}?`)) void submit(() => catalogApi.updateSku(s.id, { version: s.version, active: !s.active }), 'SKU status updated.'); }}>{s.active ? 'Deactivate' : 'Activate'}</Button></>}</td></tr>)}</tbody></table>{!loading && !skus.length && <p className="py-3 text-sm text-muted-foreground">No SKUs found.</p>}</div></CardContent></Card>
    {canCreate && <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Plus className="h-4 w-4" />Add Product</CardTitle></CardHeader><CardContent><form className="grid gap-3 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); void submit(() => catalogApi.createProduct({ name, kind, description: '', ...(categoryId ? { categoryId } : {}), ...(brandId ? { brandId } : {}) }), 'Product saved.').then((ok) => { if (ok) setName(''); }); }}>
      <div><Label htmlFor="product-name">Name</Label><Input id="product-name" required value={name} onChange={(e) => setName(e.target.value)} /></div><div><Label htmlFor="kind">Inventory type</Label><select id="kind" className={selectStyle} value={kind} onChange={(e) => setKind(e.target.value as InventoryType)}><option value="FINISHED_GOODS">Finished goods</option><option value="RAW_MATERIAL">Raw material</option><option value="PACKAGING_MATERIAL">Packaging material</option></select></div><div><Label htmlFor="category">Category</Label><select id="category" className={selectStyle} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}><option value="">None</option>{categories.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div><div><Label htmlFor="brand">Brand</Label><select id="brand" className={selectStyle} value={brandId} onChange={(e) => setBrandId(e.target.value)}><option value="">None</option>{brands.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div><Button disabled={busy || !name.trim()}>Save Product</Button>
    </form></CardContent></Card>}
    {canSku && <Card><CardHeader><CardTitle className="text-base">Add SKU</CardTitle></CardHeader><CardContent><form className="grid gap-3 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); void submit(() => catalogApi.createSku(productId, { unitId, packSize, unitsPerCarton: 1, mrpPaise: Number(mrp) }), 'SKU saved.'); }}>
      <div><Label htmlFor="sku-product">Product</Label><select id="sku-product" className={selectStyle} required value={productId} onChange={(e) => setProductId(e.target.value)}><option value="">Select</option>{products.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div><div><Label htmlFor="pack">Pack size</Label><Input id="pack" required value={packSize} onChange={(e) => setPackSize(e.target.value)} /></div><div><Label htmlFor="unit">Unit</Label><select id="unit" className={selectStyle} required value={unitId} onChange={(e) => setUnitId(e.target.value)}><option value="">Select</option>{units.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div><div><Label htmlFor="mrp">MRP (paise)</Label><Input id="mrp" type="number" min="0" step="1" required value={mrp} onChange={(e) => setMrp(e.target.value)} /></div><Button disabled={busy || !productId || !unitId}>Save SKU</Button>
    </form><p className="mt-2 text-xs text-muted-foreground">{units.length ? 'Units per carton defaults to one.' : 'An administrator must create a measurement unit before adding SKUs.'}</p></CardContent></Card>}
    {canPrice && <Card><CardHeader><CardTitle className="text-base">Set Price</CardTitle></CardHeader><CardContent><form className="grid gap-3 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); void submit(() => catalogApi.setPrice({ skuId, channel, minimumQuantity: '1', pricePaise: Number(price), effectiveFrom: date, taxInclusive: false, reason: 'Catalogue price' }), 'Price saved.'); }}><div><Label htmlFor="price-sku">SKU</Label><select id="price-sku" className={selectStyle} required value={skuId} onChange={(e) => setSkuId(e.target.value)}><option value="">Select</option>{skus.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.packSize}</option>)}</select></div><div><Label htmlFor="channel">Channel</Label><select id="channel" className={selectStyle} value={channel} onChange={(e) => setChannel(e.target.value)}>{['DIRECT_CUSTOMER','SUPER_STOCKIST','DISTRIBUTOR','RETAILER'].map((x) => <option key={x} value={x}>{x.replaceAll('_', ' ')}</option>)}</select></div><div><Label htmlFor="price">Price (paise)</Label><Input id="price" type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} required /></div><div><Label htmlFor="date">Effective date</Label><Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div><Button disabled={busy || !skuId}>Save Price</Button></form></CardContent></Card>}
  </div>;
}
