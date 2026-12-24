'use client';

import * as React from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { downloadDealerImportTemplateXlsx } from '@/lib/excel-dealers';
import { toPaise } from '@/lib/money';
import { useErpStore } from '@/store/use-erp-store';
import { DealerRecord, DealerType, GstRegistrationStatus } from '@/types/dealers';

interface ParsedImportRow {
  rowIndex: number;
  dealerCode: string;
  businessName: string;
  contactPerson: string;
  dealerType: string;
  mobile: string;
  city: string;
  state: string;
  status: 'Valid' | 'Duplicate' | 'Invalid';
  note: string;
  normalizedDealer?: DealerRecord;
}

const VALID_TYPES = new Set<DealerType>([
  'Super Stockist',
  'Distributor',
  'Retailer',
  'Direct Customer',
]);

export function DealerImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const dealers = useErpStore((s) => s.dealers);
  const importDealersBatch = useErpStore((s) => s.importDealersBatch);
  const pushToast = useErpStore((s) => s.pushToast);

  const [parsedRows, setParsedRows] = React.useState<ParsedImportRow[]>([]);
  const [importedCount, setImportedCount] = React.useState<number | null>(null);
  const [fileName, setFileName] = React.useState<string>('');

  React.useEffect(() => {
    if (!open) {
      setParsedRows([]);
      setImportedCount(null);
      setFileName('');
    }
  }, [open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setImportedCount(null);

    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

    const existingCodes = new Set(dealers.map((d) => d.dealerCode.toLowerCase()));
    const existingGstins = new Set(
      dealers.filter((d) => d.gstin).map((d) => d.gstin!.toLowerCase())
    );
    const seenInFile = new Set<string>();

    const evaluated: ParsedImportRow[] = rawJson.map((r, idx) => {
      const dealerCode = String(r.DealerCode ?? r['Dealer ID'] ?? '').trim().toUpperCase();
      const businessName = String(r.BusinessName ?? r['Business Name'] ?? '').trim();
      const contactPerson = String(r.ContactPerson ?? r['Contact Person'] ?? '').trim();
      const dealerType = String(r.DealerType ?? r['Dealer Type'] ?? '').trim();
      const mobile = String(r.Mobile ?? r['Mobile Number'] ?? '').trim();
      const city = String(r.City ?? '').trim();
      const district = String(r.District ?? city).trim();
      const state = String(r.State ?? '').trim();
      const territory = String(r.Territory ?? `${city} Zone`).trim();
      const gstStatus = String(r.GSTStatus ?? 'Unregistered').trim() as GstRegistrationStatus;
      const gstin = String(r.GSTIN ?? '').trim().toUpperCase();

      if (!dealerCode || !businessName || !dealerType || !mobile || !city || !state) {
        return {
          rowIndex: idx + 2,
          dealerCode: dealerCode || '—',
          businessName: businessName || '—',
          contactPerson: contactPerson || '—',
          dealerType: dealerType || '—',
          mobile: mobile || '—',
          city: city || '—',
          state: state || '—',
          status: 'Invalid',
          note: 'Missing required fields (DealerCode, BusinessName, DealerType, Mobile, City, State).',
        };
      }

      if (!VALID_TYPES.has(dealerType as DealerType)) {
        return {
          rowIndex: idx + 2,
          dealerCode,
          businessName,
          contactPerson,
          dealerType,
          mobile,
          city,
          state,
          status: 'Invalid',
          note: `Invalid DealerType "${dealerType}". Must be Super Stockist, Distributor, Retailer, or Direct Customer.`,
        };
      }

      if (existingCodes.has(dealerCode.toLowerCase()) || seenInFile.has(dealerCode.toLowerCase())) {
        return {
          rowIndex: idx + 2,
          dealerCode,
          businessName,
          contactPerson,
          dealerType,
          mobile,
          city,
          state,
          status: 'Duplicate',
          note: `Duplicate Dealer ID "${dealerCode}" — existing records are never overwritten.`,
        };
      }

      if (gstin && existingGstins.has(gstin.toLowerCase())) {
        return {
          rowIndex: idx + 2,
          dealerCode,
          businessName,
          contactPerson,
          dealerType,
          mobile,
          city,
          state,
          status: 'Duplicate',
          note: `Duplicate GSTIN "${gstin}" matches existing dealer.`,
        };
      }

      seenInFile.add(dealerCode.toLowerCase());

      const normalizedDealer: DealerRecord = {
        id: `dlr-imp-${Date.now()}-${idx}`,
        dealerCode,
        businessName,
        tradeName: businessName,
        contactPerson: contactPerson || 'Proprietor',
        dealerType: dealerType as DealerType,
        mobile,
        email: String(r.Email ?? `${dealerCode.toLowerCase()}@dealer.in`),
        registrationDate: '2026-12-24',
        gstStatus: ['Registered', 'Unregistered', 'Composition'].includes(gstStatus)
          ? gstStatus
          : 'Unregistered',
        gstin: gstin || undefined,
        status: 'Active',
        billingAddress: `${city}, ${state}`,
        shippingAddress: `${city}, ${state}`,
        sameAsBilling: true,
        pincode: '500001',
        city,
        district,
        state,
        country: 'India',
        territory,
        assignedEmployeeAccountId: 'acc-emp-a',
        assignedEmployeeName: String(r.AssignedEmployee ?? 'Ramesh Kumar'),
        assignedManagerName: 'Ananya Nair',
        pricingCategory:
          dealerType === 'Super Stockist'
            ? 'Tier-1 Super Stockist'
            : dealerType === 'Retailer'
            ? 'Tier-3 Retail MRP-Linked'
            : 'Tier-2 Wholesale Distributor',
        monthlySalesTargetPaise: 4000000,
        openingBalancePaise: toPaise(Number(r.OpeningBalanceINR) || 0),
        openingBalanceDate: '2026-12-01',
        creditLimitPaise: toPaise(Number(r.CreditLimitINR) || 50000),
        creditPeriodDays: 21,
        paymentTerms: 'Net 21 Days',
        defaultPriceList: `${state} Standard PL-2026`,
        preferredPaymentMethod: 'UPI',
        specialDiscountEligible: false,
        overdueDays: 0,
        documents: [],
      };

      return {
        rowIndex: idx + 2,
        dealerCode,
        businessName,
        contactPerson: normalizedDealer.contactPerson,
        dealerType,
        mobile,
        city,
        state,
        status: 'Valid',
        note: 'Ready to import',
        normalizedDealer,
      };
    });

    setParsedRows(evaluated);
  };

  const validRows = parsedRows.filter((r) => r.status === 'Valid');
  const duplicateRows = parsedRows.filter((r) => r.status === 'Duplicate');
  const invalidRows = parsedRows.filter((r) => r.status === 'Invalid');

  const handleConfirmImport = () => {
    const dealersToAdd = validRows
      .map((r) => r.normalizedDealer)
      .filter((d): d is DealerRecord => !!d);
    const added = importDealersBatch(dealersToAdd);
    setImportedCount(added);
    pushToast(
      `Imported ${added} Dealer(s)`,
      'Valid dealers added to local mock directory without overwriting existing IDs.',
      'success'
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            Import Dealers & Customers (CSV / XLSX)
          </DialogTitle>
          <DialogDescription>
            Validate duplicate IDs/GSTINs and missing fields before importing into mock data.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-secondary/35 p-4">
            <div className="space-y-1">
              <p className="font-semibold text-foreground">Step 1: Download Sample Template or Upload Sheet</p>
              <p className="text-muted-foreground">
                Supports `.xlsx`, `.xls`, and `.csv`. Duplicate rows are automatically blocked.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadDealerImportTemplateXlsx()}
              >
                <Download className="h-3.5 w-3.5" />
                Download Sample Template
              </Button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                <Upload className="h-3.5 w-3.5" />
                Upload CSV / XLSX
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {parsedRows.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                <div className="rounded border p-2.5">
                  <p className="text-[10px] text-muted-foreground">Total Rows</p>
                  <p className="font-heading text-base font-bold">{parsedRows.length}</p>
                </div>
                <div className="rounded border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30 p-2.5">
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-300">Valid</p>
                  <p className="font-heading text-base font-bold text-emerald-700 dark:text-emerald-300">
                    {validRows.length}
                  </p>
                </div>
                <div className="rounded border border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/30 p-2.5">
                  <p className="text-[10px] text-amber-700 dark:text-amber-300">Duplicate</p>
                  <p className="font-heading text-base font-bold text-amber-700 dark:text-amber-300">
                    {duplicateRows.length}
                  </p>
                </div>
                <div className="rounded border border-red-200 bg-red-50/60 dark:border-red-900 dark:bg-red-950/30 p-2.5">
                  <p className="text-[10px] text-red-700 dark:text-red-300">Invalid</p>
                  <p className="font-heading text-base font-bold text-red-700 dark:text-red-300">
                    {invalidRows.length}
                  </p>
                </div>
                <div className="rounded border p-2.5">
                  <p className="text-[10px] text-muted-foreground">Imported</p>
                  <p className="font-heading text-base font-bold text-primary">
                    {importedCount ?? 0}
                  </p>
                </div>
              </div>

              <div className="max-h-60 overflow-auto rounded-md border">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b bg-secondary/60 text-muted-foreground uppercase">
                      <th className="px-3 py-2">Row</th>
                      <th className="px-3 py-2">Dealer ID</th>
                      <th className="px-3 py-2">Business Name</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Validation Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {parsedRows.map((r) => (
                      <tr key={r.rowIndex}>
                        <td className="px-3 py-2 tabular-nums">#{r.rowIndex}</td>
                        <td className="px-3 py-2 font-mono font-semibold">{r.dealerCode}</td>
                        <td className="px-3 py-2">{r.businessName}</td>
                        <td className="px-3 py-2">{r.dealerType}</td>
                        <td className="px-3 py-2">
                          <Badge
                            variant={
                              r.status === 'Valid'
                                ? 'success'
                                : r.status === 'Duplicate'
                                ? 'warning'
                                : 'danger'
                            }
                          >
                            {r.status}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">{r.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {importedCount !== null && (
                <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Successfully imported {importedCount} valid dealer(s) from {fileName}.</span>
                </div>
              )}
            </>
          )}

          {fileName && parsedRows.length === 0 && (
            <div className="flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              <span>No data rows detected in {fileName}. Download the sample template for column headers.</span>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t pt-3">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button
              size="sm"
              disabled={validRows.length === 0 || importedCount !== null}
              onClick={handleConfirmImport}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm Import ({validRows.length})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
