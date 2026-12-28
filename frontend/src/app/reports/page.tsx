'use client';

import * as React from 'react';
import { Download, FileSpreadsheet, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  downloadReportPdf,
  downloadWorkbookXlsx,
  paiseStrToRupeesNum,
  sanitizeCell,
} from '@/lib/erp-documents';
import { formatPaiseStringINR } from '@/lib/money';
import { ApiDealer, ApiWarehouse, commerceApi } from '@/services/commerce-api';
import { ApiReportResponse, ApiReportType, reportsApi } from '@/services/reports-api';
import { settingsApi } from '@/services/settings-api';

interface ReportColumn {
  header: string;
  key: string;
  isPaise?: boolean;
}

const REPORT_DEFINITIONS: Array<{
  type: ApiReportType;
  label: string;
  columns: ReportColumn[];
}> = [
  {
    type: 'sales',
    label: 'Sales Register',
    columns: [
      { header: 'Invoice #', key: 'invoiceNumber' },
      { header: 'Date', key: 'date' },
      { header: 'Due Date', key: 'dueDate' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'Taxable', key: 'taxablePaise', isPaise: true },
      { header: 'Discount', key: 'discountPaise', isPaise: true },
      { header: 'GST', key: 'gstPaise', isPaise: true },
      { header: 'Total', key: 'totalPaise', isPaise: true },
    ],
  },
  {
    type: 'payments',
    label: 'Payment Collections',
    columns: [
      { header: 'Receipt #', key: 'receiptNumber' },
      { header: 'Date', key: 'collectedAt' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'Method', key: 'method' },
      { header: 'Reference', key: 'reference' },
      { header: 'Status', key: 'status' },
      { header: 'Amount', key: 'amountPaise', isPaise: true },
    ],
  },
  {
    type: 'outstanding',
    label: 'Outstanding Balances',
    columns: [
      { header: 'Code', key: 'dealerCode' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'State', key: 'state' },
      { header: 'Credit Limit', key: 'creditLimitPaise', isPaise: true },
      { header: 'Overdue', key: 'overduePaise', isPaise: true },
      { header: 'Outstanding', key: 'outstandingPaise', isPaise: true },
    ],
  },
  {
    type: 'aging',
    label: 'Receivable Aging',
    columns: [
      { header: 'Dealer', key: 'dealerName' },
      { header: 'Current', key: 'currentPaise', isPaise: true },
      { header: '1-30d', key: 'bucket1To30Paise', isPaise: true },
      { header: '31-60d', key: 'bucket31To60Paise', isPaise: true },
      { header: '61-90d', key: 'bucket61To90Paise', isPaise: true },
      { header: '90+d', key: 'bucket90PlusPaise', isPaise: true },
      { header: 'Outstanding', key: 'outstandingPaise', isPaise: true },
    ],
  },
  {
    type: 'ledger',
    label: 'Account Ledger',
    columns: [
      { header: 'Date', key: 'date' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'Type', key: 'kind' },
      { header: 'Description', key: 'description' },
      { header: 'Debit', key: 'debitPaise', isPaise: true },
      { header: 'Credit', key: 'creditPaise', isPaise: true },
      { header: 'Balance', key: 'runningBalancePaise', isPaise: true },
    ],
  },
  {
    type: 'product-sales',
    label: 'Product Sales',
    columns: [
      { header: 'Code', key: 'code' },
      { header: 'Product', key: 'productName' },
      { header: 'Qty Sold', key: 'quantitySold' },
      { header: 'Taxable', key: 'taxablePaise', isPaise: true },
      { header: 'GST', key: 'gstPaise', isPaise: true },
      { header: 'Total', key: 'totalPaise', isPaise: true },
    ],
  },
  {
    type: 'sku-sales',
    label: 'SKU Sales',
    columns: [
      { header: 'SKU', key: 'code' },
      { header: 'Product', key: 'productName' },
      { header: 'Pack', key: 'packSize' },
      { header: 'Qty Sold', key: 'quantitySold' },
      { header: 'Taxable', key: 'taxablePaise', isPaise: true },
      { header: 'Total', key: 'totalPaise', isPaise: true },
    ],
  },
  {
    type: 'dealer-performance',
    label: 'Dealer Performance',
    columns: [
      { header: 'Code', key: 'dealerCode' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'State', key: 'state' },
      { header: 'Billed', key: 'billedPaise', isPaise: true },
      { header: 'Paid', key: 'paidPaise', isPaise: true },
      { header: 'Returns', key: 'returnsPaise', isPaise: true },
      { header: 'Net Sales', key: 'netSalesPaise', isPaise: true },
    ],
  },
  {
    type: 'employee-performance',
    label: 'Employee Performance',
    columns: [
      { header: 'Emp ID', key: 'employeeCode' },
      { header: 'Name', key: 'name' },
      { header: 'Territory', key: 'territory' },
      { header: 'Target', key: 'targetPaise', isPaise: true },
      { header: 'Approved Sales', key: 'approvedSalesPaise', isPaise: true },
      { header: 'Collections', key: 'approvedCollectionsPaise', isPaise: true },
      { header: '%', key: 'achievementPercent' },
    ],
  },
  {
    type: 'returns',
    label: 'Sales Returns',
    columns: [
      { header: 'Credit Note #', key: 'creditNoteNumber' },
      { header: 'Date', key: 'date' },
      { header: 'Invoice #', key: 'invoiceNumber' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'Reason', key: 'reason' },
      { header: 'Status', key: 'status' },
      { header: 'Credit', key: 'totalPaise', isPaise: true },
    ],
  },
  {
    type: 'inventory',
    label: 'Inventory Balances',
    columns: [
      { header: 'Warehouse', key: 'warehouse' },
      { header: 'SKU', key: 'skuCode' },
      { header: 'Product', key: 'productName' },
      { header: 'Batch', key: 'batchNo' },
      { header: 'Expiry', key: 'expiryDate' },
      { header: 'Available', key: 'availableQuantity' },
      { header: 'Quarantine', key: 'quarantinedQuantity' },
      { header: 'Damaged', key: 'damagedQuantity' },
    ],
  },
  {
    type: 'stock-movements',
    label: 'Stock Movements',
    columns: [
      { header: 'Date', key: 'date' },
      { header: 'Kind', key: 'kind' },
      { header: 'Dir', key: 'direction' },
      { header: 'WH', key: 'warehouse' },
      { header: 'SKU', key: 'skuCode' },
      { header: 'Batch', key: 'batchNo' },
      { header: 'Qty', key: 'quantity' },
      { header: 'Note', key: 'note' },
    ],
  },
  {
    type: 'discounts',
    label: 'Discounts Summary',
    columns: [
      { header: 'Invoice #', key: 'invoiceNumber' },
      { header: 'Date', key: 'date' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'Taxable', key: 'taxablePaise', isPaise: true },
      { header: 'Discount', key: 'discountPaise', isPaise: true },
      { header: 'Invoice Total', key: 'totalPaise', isPaise: true },
    ],
  },
  {
    type: 'gst-sales',
    label: 'GST Sales Summary',
    columns: [
      { header: 'Invoice #', key: 'invoiceNumber' },
      { header: 'Date', key: 'date' },
      { header: 'Dealer', key: 'dealerName' },
      { header: 'GSTIN', key: 'gstin' },
      { header: 'HSN', key: 'hsnSummary' },
      { header: 'Taxable', key: 'taxablePaise', isPaise: true },
      { header: 'GST', key: 'gstPaise', isPaise: true },
      { header: 'Total', key: 'totalPaise', isPaise: true },
    ],
  },
];

export default function ReportsPage() {
  const [selectedType, setSelectedType] = React.useState<ApiReportType>('sales');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [dealerId, setDealerId] = React.useState('ALL');
  const [warehouseId, setWarehouseId] = React.useState('ALL');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);

  const [dealers, setDealers] = React.useState<ApiDealer[]>([]);
  const [warehouses, setWarehouses] = React.useState<ApiWarehouse[]>([]);
  const [report, setReport] = React.useState<ApiReportResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    Promise.all([
      commerceApi.dealers().catch(() => [] as ApiDealer[]),
      commerceApi.warehouses().catch(() => [] as ApiWarehouse[]),
    ]).then(([d, w]) => {
      setDealers(d);
      setWarehouses(w);
    });
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reportsApi.fetch(selectedType, {
        page,
        limit: 25,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        dealerId,
        warehouseId,
        search: search.trim() || undefined,
      });
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run report.');
    } finally {
      setLoading(false);
    }
  }, [dealerId, fromDate, page, search, selectedType, toDate, warehouseId]);

  React.useEffect(() => {
    const t = window.setTimeout(() => { void load(); }, search.trim() ? 200 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  const activeDef = REPORT_DEFINITIONS.find((r) => r.type === selectedType) ?? REPORT_DEFINITIONS[0];

  const exportPdf = async () => {
    setExporting(true);
    setError('');
    try {
      const [full, profile] = await Promise.all([
        reportsApi.fetch(selectedType, {
          page: 1,
          limit: 1000,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          dealerId,
          warehouseId,
          search: search.trim() || undefined,
        }),
        settingsApi.profile().catch(() => undefined),
      ]);
      const subtitle = [fromDate && `From ${fromDate}`, toDate && `To ${toDate}`, `${full.total} record(s)`].filter(Boolean).join(' · ');
      await downloadReportPdf(full.title, activeDef.columns, full.data, profile, subtitle);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExporting(false);
    }
  };

  const exportExcel = async () => {
    setExporting(true);
    setError('');
    try {
      const full = await reportsApi.fetch(selectedType, {
        page: 1,
        limit: 1000,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        dealerId,
        warehouseId,
        search: search.trim() || undefined,
      });
      const sheetRows = full.data.map((row) => {
        const mapped: Record<string, unknown> = {};
        for (const col of activeDef.columns) {
          if (col.isPaise) mapped[`${col.header} (INR)`] = paiseStrToRupeesNum(String(row[col.key] ?? '0'));
          else mapped[col.header] = sanitizeCell(row[col.key] ?? '');
        }
        return mapped;
      });
      downloadWorkbookXlsx(
        activeDef.label,
        [
          [`MSR AROMA PRIVATE LIMITED — ${full.title}`],
          [`Generated: ${new Date().toLocaleString('en-IN')} · Records: ${full.total}`],
        ],
        sheetRows,
        `msr-report-${selectedType}.xlsx`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="outline">ANALYTICS · LIVE POSTGRESQL REPORTS</Badge>
          <h1 className="mt-2 font-heading text-2xl font-bold">Report Centre</h1>
          <p className="text-sm text-muted-foreground">
            Server-aggregated database reports across all 14 active scopes with real PDF & Excel downloads.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={exporting || loading} onClick={() => void exportPdf()}>
            <Download className="h-4 w-4" />Download PDF
          </Button>
          <Button size="sm" variant="outline" disabled={exporting || loading} onClick={() => void exportExcel()}>
            <FileSpreadsheet className="h-4 w-4" />Export Excel
          </Button>
        </div>
      </div>

      {/* Report Type Selector Grid */}
      <div className="flex flex-wrap gap-1.5">
        {REPORT_DEFINITIONS.map((def) => (
          <Button
            key={def.type}
            size="sm"
            variant={selectedType === def.type ? 'default' : 'outline'}
            onClick={() => { setSelectedType(def.type); setPage(1); }}
          >
            {def.label}
          </Button>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-5">
          <div>
            <Label className="text-xs">From Date</Label>
            <Input type="date" value={fromDate} onChange={(e) => { setPage(1); setFromDate(e.target.value); }} />
          </div>
          <div>
            <Label className="text-xs">To Date</Label>
            <Input type="date" value={toDate} onChange={(e) => { setPage(1); setToDate(e.target.value); }} />
          </div>
          <div>
            <Label className="text-xs">Dealer</Label>
            <Select value={dealerId} onValueChange={(v) => { setPage(1); setDealerId(v); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Authorized Dealers</SelectItem>
                {dealers.map((d) => <SelectItem key={d.id} value={d.id}>{d.businessName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Warehouse</Label>
            <Select value={warehouseId} onValueChange={(v) => { setPage(1); setWarehouseId(v); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Warehouses</SelectItem>
                {warehouses.map((w) => <SelectItem key={w.id} value={w.id}>{w.code} · {w.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Search</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Filter rows..." />
            </div>
          </div>
        </CardContent>
      </Card>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {report && Object.keys(report.totals).length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Object.entries(report.totals).map(([key, val]) => (
            <Card key={key}>
              <CardContent className="p-3">
                <p className="text-[11px] uppercase text-muted-foreground">{key.replace('Paise', '').replace(/([A-Z])/g, ' $1')}</p>
                <p className="mt-1 text-base font-bold tabular-nums">
                  {key.endsWith('Paise') ? formatPaiseStringINR(String(val)) : String(val)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{report?.title ?? activeDef.label} ({report?.total ?? 0})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-x-auto rounded border">
            <table className="w-full min-w-[780px] text-xs">
              <thead className="bg-muted/40">
                <tr>
                  {activeDef.columns.map((c) => <th key={c.key} className="px-3 py-2 text-left">{c.header}</th>)}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={activeDef.columns.length} className="px-3 py-8 text-center text-muted-foreground">Running database query…</td></tr>
                ) : !report || report.data.length === 0 ? (
                  <tr><td colSpan={activeDef.columns.length} className="px-3 py-8 text-center text-muted-foreground">No records matched the current report filters.</td></tr>
                ) : report.data.map((row, idx) => (
                  <tr key={idx} className="border-t">
                    {activeDef.columns.map((col) => (
                      <td key={col.key} className={`px-3 py-2.5 ${col.isPaise ? 'tabular-nums font-medium' : ''}`}>
                        {col.isPaise ? formatPaiseStringINR(String(row[col.key] ?? '0')) : String(row[col.key] ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Page {page} of {Math.max(1, report?.totalPages ?? 1)}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button size="sm" variant="outline" disabled={loading || page >= (report?.totalPages ?? 1)} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
