import * as XLSX from 'xlsx';
import { formatDateIN } from '@/lib/formatters';
import { fromPaise } from '@/lib/money';
import {
  AccountLedgerRow,
  ComputedDealerFinancials,
  DealerLedgerSourceTxn,
  DealerRecord,
  DealerSkuSummaryRow,
} from '@/types/dealers';

/**
 * Guard user-entered strings so Excel/LibreOffice cannot interpret leading '=', '+', '-', '@' as formulas.
 */
export function sanitizeSpreadsheetText(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function autoFitColumns(rows: Record<string, unknown>[]): XLSX.ColInfo[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((k) => {
    let maxLen = k.length + 2;
    for (const r of rows) {
      const val = r[k] === null || r[k] === undefined ? '' : String(r[k]);
      maxLen = Math.max(maxLen, Math.min(48, val.length + 2));
    }
    return { wch: maxLen };
  });
}

function appendSheetWithMetadata(
  sheetName: string,
  metaLines: string[][],
  tableRows: Record<string, unknown>[],
  fileName: string
) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(metaLines);

  if (tableRows.length > 0) {
    XLSX.utils.sheet_add_json(ws, tableRows, {
      origin: `A${metaLines.length + 2}`,
      skipHeader: false,
    });
    ws['!cols'] = autoFitColumns(tableRows);
  }

  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, fileName);
}

export function exportDealersDirectoryXlsx(
  items: ComputedDealerFinancials[],
  filterDescription: string
) {
  const rows = items.map((f) => ({
    'Dealer ID': sanitizeSpreadsheetText(f.dealer.dealerCode),
    'Business Name': sanitizeSpreadsheetText(f.dealer.businessName),
    'Contact Person': sanitizeSpreadsheetText(f.dealer.contactPerson),
    'Dealer Type': sanitizeSpreadsheetText(f.dealer.dealerType),
    'Mobile Number': sanitizeSpreadsheetText(f.dealer.mobile),
    City: sanitizeSpreadsheetText(f.dealer.city),
    State: sanitizeSpreadsheetText(f.dealer.state),
    Territory: sanitizeSpreadsheetText(f.dealer.territory),
    'Assigned Employee': sanitizeSpreadsheetText(f.dealer.assignedEmployeeName),
    'Total Billed (INR)': fromPaise(f.totalBilledPaise),
    'Total Paid (INR)': fromPaise(f.totalPaidPaise),
    'Outstanding (INR)': fromPaise(f.outstandingPaise),
    'Credit Limit (INR)': fromPaise(f.effectiveCreditLimitPaise),
    'Last Transaction': f.lastTransactionDate ? formatDateIN(f.lastTransactionDate) : '—',
    Status: sanitizeSpreadsheetText(f.dealer.status),
  }));

  const totalsRow: Record<string, unknown> = {
    'Dealer ID': 'TOTAL',
    'Business Name': `${items.length} Dealers`,
    'Contact Person': '',
    'Dealer Type': '',
    'Mobile Number': '',
    City: '',
    State: '',
    Territory: '',
    'Assigned Employee': '',
    'Total Billed (INR)': items.reduce((a, x) => a + fromPaise(x.totalBilledPaise), 0),
    'Total Paid (INR)': items.reduce((a, x) => a + fromPaise(x.totalPaidPaise), 0),
    'Outstanding (INR)': items.reduce((a, x) => a + fromPaise(x.outstandingPaise), 0),
    'Credit Limit (INR)': items.reduce((a, x) => a + fromPaise(x.effectiveCreditLimitPaise), 0),
    'Last Transaction': '',
    Status: '',
  };

  appendSheetWithMetadata(
    'Dealers Directory',
    [
      ['MSR AROMA PRIVATE LIMITED — Dealer Directory Export (Demo)'],
      [`Filters Applied: ${sanitizeSpreadsheetText(filterDescription)}`],
      [`Generated On: 24/12/2026`],
    ],
    [...rows, totalsRow],
    `MSR_Aroma_Dealers_${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportDealerLedgerXlsx(
  dealer: DealerRecord,
  rowsInput: AccountLedgerRow[],
  totals: { totalDebitPaise: number; totalCreditPaise: number; closingBalancePaise: number },
  dateRangeLabel: string
) {
  const rows = rowsInput.map((r) => ({
    Date: formatDateIN(r.date),
    'Transaction Number': sanitizeSpreadsheetText(r.txnNumber),
    Description: sanitizeSpreadsheetText(r.description),
    'Reference Number': sanitizeSpreadsheetText(r.referenceNo),
    'Debit (INR)': fromPaise(r.debitPaise),
    'Credit (INR)': fromPaise(r.creditPaise),
    'Running Balance (INR)': fromPaise(r.runningBalancePaise),
    Employee: sanitizeSpreadsheetText(r.employeeName),
  }));

  rows.push({
    Date: 'TOTAL',
    'Transaction Number': '',
    Description: 'Closing Ledger Summary',
    'Reference Number': '',
    'Debit (INR)': fromPaise(totals.totalDebitPaise),
    'Credit (INR)': fromPaise(totals.totalCreditPaise),
    'Running Balance (INR)': fromPaise(totals.closingBalancePaise),
    Employee: '',
  });

  appendSheetWithMetadata(
    'Account Ledger',
    [
      ['MSR AROMA PRIVATE LIMITED — Dealer Account Ledger (Demo)'],
      [`Dealer: ${sanitizeSpreadsheetText(dealer.businessName)} (${dealer.dealerCode})`],
      [`Period: ${sanitizeSpreadsheetText(dateRangeLabel)}`],
    ],
    rows,
    `Ledger_${dealer.dealerCode}.xlsx`
  );
}

export function exportDealerPaymentsXlsx(
  dealer: DealerRecord,
  payments: DealerLedgerSourceTxn[]
) {
  const rows = payments.map((p) => ({
    'Receipt Number': sanitizeSpreadsheetText(p.txnNumber),
    'Payment Date': formatDateIN(p.date),
    'Payment Method': sanitizeSpreadsheetText(p.paymentMode ?? 'Cash'),
    'Transaction Reference': sanitizeSpreadsheetText(p.referenceNo),
    'Amount (INR)': fromPaise(p.amountPaise),
    'Collected By': sanitizeSpreadsheetText(p.employeeName),
    'Approval Status': sanitizeSpreadsheetText(p.approvalStatus),
    'Cheque Status': sanitizeSpreadsheetText(p.chequeStatus ?? 'N/A'),
  }));

  rows.push({
    'Receipt Number': 'TOTAL',
    'Payment Date': '',
    'Payment Method': '',
    'Transaction Reference': `${payments.length} Receipts`,
    'Amount (INR)': payments
      .filter((p) => p.approvalStatus === 'Approved')
      .reduce((a, p) => a + fromPaise(p.amountPaise), 0),
    'Collected By': 'Approved Total Only',
    'Approval Status': '',
    'Cheque Status': '',
  });

  appendSheetWithMetadata(
    'Payment History',
    [
      ['MSR AROMA PRIVATE LIMITED — Dealer Payment History (Demo)'],
      [`Dealer: ${sanitizeSpreadsheetText(dealer.businessName)} (${dealer.dealerCode})`],
    ],
    rows,
    `Payments_${dealer.dealerCode}.xlsx`
  );
}

export function exportDealerSkuSalesXlsx(
  dealer: DealerRecord,
  skuRows: DealerSkuSummaryRow[]
) {
  const rows = skuRows.map((s) => ({
    'SKU Code': sanitizeSpreadsheetText(s.skuCode),
    'Product Name': sanitizeSpreadsheetText(s.productName),
    'Pack Size': sanitizeSpreadsheetText(s.packSize),
    'Qty Purchased': s.quantityPurchased,
    'Qty Returned': s.quantityReturned,
    'Net Qty': s.netQuantity,
    'Avg Selling Price (INR)': fromPaise(s.avgSellingPricePaise),
    'Total Sales Value (INR)': fromPaise(s.totalSalesValuePaise),
    'Last Purchase Date': formatDateIN(s.lastPurchaseDate),
  }));

  rows.push({
    'SKU Code': 'TOTAL',
    'Product Name': `${skuRows.length} SKUs`,
    'Pack Size': '',
    'Qty Purchased': skuRows.reduce((a, s) => a + s.quantityPurchased, 0),
    'Qty Returned': skuRows.reduce((a, s) => a + s.quantityReturned, 0),
    'Net Qty': skuRows.reduce((a, s) => a + s.netQuantity, 0),
    'Avg Selling Price (INR)': 0,
    'Total Sales Value (INR)': skuRows.reduce((a, s) => a + fromPaise(s.totalSalesValuePaise), 0),
    'Last Purchase Date': '',
  });

  appendSheetWithMetadata(
    'SKU Sales Analysis',
    [
      ['MSR AROMA PRIVATE LIMITED — Dealer SKU Sales (Demo)'],
      [`Dealer: ${sanitizeSpreadsheetText(dealer.businessName)} (${dealer.dealerCode})`],
    ],
    rows,
    `SKU_Sales_${dealer.dealerCode}.xlsx`
  );
}

export function downloadDealerImportTemplateXlsx() {
  const sampleRows = [
    {
      DealerCode: 'MSR-D0033',
      BusinessName: 'Nalgonda Spice Trading Co',
      ContactPerson: 'Suresh Goud',
      DealerType: 'Distributor',
      Mobile: '+91 98480 65432',
      Email: 'nalgondaspice@example.in',
      City: 'Nalgonda',
      District: 'Nalgonda',
      State: 'Telangana',
      Territory: 'Nalgonda Belt',
      AssignedEmployee: 'Ramesh Kumar',
      CreditLimitINR: 80000,
      OpeningBalanceINR: 0,
      GSTStatus: 'Registered',
      GSTIN: '36AABCN1234F1Z2',
    },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws['!cols'] = autoFitColumns(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Dealer Import Template');
  XLSX.writeFile(wb, 'MSR_Aroma_Dealer_Import_Template.xlsx');
}
