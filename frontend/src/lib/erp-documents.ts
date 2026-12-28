import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatPaiseStringINR } from '@/lib/money';
import {
  ApiCreditNote,
  ApiCustomerLedger,
  ApiInvoice,
  ApiPayment,
  ApiSalesReturn,
  ApiStockBalance,
} from '@/services/commerce-api';
import { CatalogPriceHistoryEntry, CatalogSku } from '@/services/catalog-api';
import { ApiParty } from '@/services/parties-api';
import { ApiCompanyProfile } from '@/services/settings-api';

const DEFAULT_COMPANY: ApiCompanyProfile = {
  companyId: 'default',
  companyName: 'MSR AROMA PRIVATE LIMITED',
  tradeName: 'MSR AROMA',
  tagline: 'PURITY IS OUR PROMISE',
  logoUrl: '',
  gstin: '',
  pan: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  phone: '',
  email: '',
  financialYear: 'FY 2026-27',
  invoicePrefix: 'INV-',
  receiptPrefix: 'RCT-',
  creditNotePrefix: 'CN-',
  documentFooter: 'Thank you for your business.',
  bankName: '',
  bankAccountName: '',
  bankAccountNumber: '',
  bankIfsc: '',
  bankBranch: '',
  defaultPaymentTermsDays: 15,
  defaultGstRateBasisPoints: 0,
};

let cachedFonts: { regularBase64: string; boldBase64: string } | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function setupPdfFont(doc: jsPDF): Promise<string> {
  if (typeof window === 'undefined') return 'helvetica';
  try {
    if (!cachedFonts) {
      const [regRes, boldRes] = await Promise.all([
        fetch('/fonts/DejaVuSans.ttf'),
        fetch('/fonts/DejaVuSans-Bold.ttf'),
      ]);
      if (regRes.ok && boldRes.ok) {
        const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()]);
        cachedFonts = {
          regularBase64: arrayBufferToBase64(regBuf),
          boldBase64: arrayBufferToBase64(boldBuf),
        };
      }
    }
    if (cachedFonts) {
      doc.addFileToVFS('DejaVuSans.ttf', cachedFonts.regularBase64);
      doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
      doc.addFileToVFS('DejaVuSans-Bold.ttf', cachedFonts.boldBase64);
      doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');
      doc.setFont('DejaVuSans', 'normal');
      return 'DejaVuSans';
    }
  } catch {
    // fallback cleanly to helvetica
  }
  return 'helvetica';
}

function fmtMoney(paise: string | number | bigint, fontFamily: string): string {
  const formatted = formatPaiseStringINR(String(paise ?? '0'));
  return fontFamily === 'DejaVuSans' ? formatted : formatted.replaceAll('₹', 'Rs.');
}

function drawCompanyHeader(doc: jsPDF, fontFamily: string, profile: ApiCompanyProfile, heading: string, metaLine: string) {
  const width = doc.internal.pageSize.getWidth();
  doc.setFillColor(7, 31, 27);
  doc.rect(0, 0, width, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(14);
  doc.text(profile.companyName || DEFAULT_COMPANY.companyName, 14, 12);
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 168, 83);
  doc.text(profile.tagline || DEFAULT_COMPANY.tagline, 14, 18);
  doc.setTextColor(229, 231, 235);
  const subParts = [
    profile.gstin ? `GSTIN: ${profile.gstin}` : '',
    [profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', '),
    profile.phone || profile.email,
  ].filter(Boolean);
  if (subParts.length) doc.text(subParts.join(' · ').slice(0, 105), 14, 24);

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(heading, width - 14, 13, { align: 'right' });
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(8.5);
  doc.text(metaLine, width - 14, 20, { align: 'right' });
  doc.setTextColor(16, 24, 40);
}

function addPageFooters(doc: jsPDF, fontFamily: string, profile: ApiCompanyProfile) {
  const totalPages = doc.getNumberOfPages();
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const stamp = new Date().toLocaleString('en-IN');
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(102, 112, 133);
    doc.text(profile.documentFooter || 'Thank you for your business.', 14, height - 9);
    doc.text(`Generated ${stamp} · Page ${i} of ${totalPages}`, width - 14, height - 9, { align: 'right' });
  }
}

export function sanitizeCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export function paiseStrToRupeesNum(paise: string | number | bigint | undefined): number {
  const n = Number(paise ?? 0);
  return Number.isFinite(n) ? Number((n / 100).toFixed(2)) : 0;
}

export async function downloadSalesInvoicePdf(invoice: ApiInvoice, profile: ApiCompanyProfile = DEFAULT_COMPANY) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const font = await setupPdfFont(doc);
  drawCompanyHeader(
    doc,
    font,
    profile,
    'TAX INVOICE',
    `${invoice.invoiceNumber} · ${invoice.status.replaceAll('_', ' ')}`
  );

  doc.setFont(font, 'bold');
  doc.setFontSize(10);
  doc.text(`Billed To: ${invoice.dealer.businessName} (${invoice.dealer.dealerCode})`, 14, 39);
  doc.setFont(font, 'normal');
  doc.setFontSize(9);
  doc.text(
    `Invoice Date: ${new Date(invoice.createdAt).toLocaleDateString('en-IN')}   Due Date: ${
      invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-IN') : 'On Receipt'
    }`,
    14,
    45
  );

  autoTable(doc, {
    startY: 51,
    head: [['#', 'Item Description', 'Qty', 'Rate', 'Discount', 'GST', 'Total']],
    body: invoice.items.map((item, idx) => [
      String(idx + 1),
      item.descriptionSnapshot,
      item.quantity,
      fmtMoney(item.unitPricePaise, font),
      fmtMoney(item.discountPaise, font),
      fmtMoney(item.gstPaise, font),
      fmtMoney(item.totalPaise, font),
    ]),
    styles: { font, fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 251] },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 100;
  doc.setFont(font, 'normal');
  doc.setFontSize(9.5);
  const rx = 196;
  doc.text(`Taxable Value: ${fmtMoney(invoice.taxablePaise, font)}`, rx, finalY + 10, { align: 'right' });
  doc.text(`Discount: ${fmtMoney(invoice.discountPaise, font)}`, rx, finalY + 16, { align: 'right' });
  doc.text(`GST Total: ${fmtMoney(invoice.gstPaise, font)}`, rx, finalY + 22, { align: 'right' });
  doc.setFont(font, 'bold');
  doc.setFontSize(11);
  doc.text(`Grand Total: ${fmtMoney(invoice.totalPaise, font)}`, rx, finalY + 30, { align: 'right' });

  if (profile.bankName || profile.bankAccountNumber) {
    doc.setFont(font, 'bold');
    doc.setFontSize(9);
    doc.text('Bank Details:', 14, finalY + 12);
    doc.setFont(font, 'normal');
    doc.setFontSize(8.5);
    doc.text(
      [profile.bankName, profile.bankAccountName, `A/C: ${profile.bankAccountNumber}`, `IFSC: ${profile.bankIfsc}`]
        .filter((v) => !v.endsWith(': '))
        .join(' · '),
      14,
      finalY + 18
    );
  }

  addPageFooters(doc, font, profile);
  doc.save(`${invoice.invoiceNumber}.pdf`);
}

export async function downloadPaymentReceiptPdf(payment: ApiPayment, profile: ApiCompanyProfile = DEFAULT_COMPANY) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const font = await setupPdfFont(doc);
  drawCompanyHeader(
    doc,
    font,
    profile,
    'PAYMENT RECEIPT',
    `${payment.receiptNumber} · ${payment.status.replaceAll('_', ' ')}`
  );

  autoTable(doc, {
    startY: 40,
    head: [['Field', 'Details']],
    body: [
      ['Receipt Number', payment.receiptNumber],
      ['Received From', `${payment.dealer.businessName} (${payment.dealer.dealerCode})`],
      ['Collection Date', new Date(payment.collectedAt).toLocaleDateString('en-IN')],
      ['Payment Method', payment.method.replaceAll('_', ' ')],
      ['Reference / UTR / Cheque #', payment.reference || '—'],
      ['Status', payment.status.replaceAll('_', ' ')],
      ['Amount Received', fmtMoney(payment.amountPaise, font)],
    ],
    styles: { font, fontSize: 9.5, cellPadding: 3 },
    headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
  });

  addPageFooters(doc, font, profile);
  doc.save(`${payment.receiptNumber}.pdf`);
}

export async function downloadAccountStatementPdf(
  dealer: Pick<ApiParty, 'dealerCode' | 'businessName' | 'city' | 'state' | 'gstin' | 'mobile'>,
  ledger: ApiCustomerLedger,
  profile: ApiCompanyProfile = DEFAULT_COMPANY,
  periodLabel = 'All Posted Entries'
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const font = await setupPdfFont(doc);
  drawCompanyHeader(doc, font, profile, 'ACCOUNT STATEMENT', `${dealer.dealerCode} · ${periodLabel}`);

  doc.setFont(font, 'bold');
  doc.setFontSize(10);
  doc.text(dealer.businessName, 14, 38);
  doc.setFont(font, 'normal');
  doc.setFontSize(8.5);
  doc.text(
    [dealer.city, dealer.state, dealer.gstin ? `GSTIN: ${dealer.gstin}` : '', dealer.mobile].filter(Boolean).join(' · ') ||
      dealer.dealerCode,
    14,
    43
  );
  doc.setFont(font, 'bold');
  doc.text(`Closing Balance: ${fmtMoney(ledger.closingBalancePaise, font)}`, 196, 40, { align: 'right' });

  autoTable(doc, {
    startY: 50,
    head: [['Date', 'Type', 'Reference', 'Description', 'Debit', 'Credit', 'Balance']],
    body: ledger.entries.map((e) => [
      new Date(e.createdAt).toLocaleDateString('en-IN'),
      e.kind.replaceAll('_', ' '),
      e.sourceType,
      e.description,
      fmtMoney(e.debitPaise, font),
      fmtMoney(e.creditPaise, font),
      fmtMoney(e.runningBalancePaise, font),
    ]),
    styles: { font, fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 251] },
    columnStyles: {
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
  });

  addPageFooters(doc, font, profile);
  doc.save(`${dealer.dealerCode}-statement.pdf`);
}

export async function downloadCreditNotePdf(
  creditNote: Pick<ApiCreditNote, 'creditNoteNumber' | 'issuedAt' | 'amountPaise' | 'reason' | 'status' | 'dealer' | 'invoice'> | ApiSalesReturn,
  profile: ApiCompanyProfile = DEFAULT_COMPANY
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const font = await setupPdfFont(doc);
  const amount = 'amountPaise' in creditNote ? creditNote.amountPaise : creditNote.totalPaise;
  const issuedDate = 'issuedAt' in creditNote ? creditNote.issuedAt : creditNote.createdAt;

  drawCompanyHeader(
    doc,
    font,
    profile,
    'CREDIT NOTE',
    `${creditNote.creditNoteNumber} · ${creditNote.status}`
  );

  const rows: string[][] = [
    ['Credit Note Number', creditNote.creditNoteNumber],
    ['Issued Date', new Date(issuedDate).toLocaleDateString('en-IN')],
    ['Dealer', `${creditNote.dealer.businessName} (${creditNote.dealer.dealerCode})`],
    ['Against Invoice', creditNote.invoice.invoiceNumber],
    ['Reason', creditNote.reason],
    ['Total Credit Amount', fmtMoney(amount, font)],
  ];

  autoTable(doc, {
    startY: 40,
    head: [['Credit Note Summary', 'Value']],
    body: rows,
    styles: { font, fontSize: 9.5, cellPadding: 3 },
    headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
  });

  if ('items' in creditNote && creditNote.items.length) {
    const startY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 100) + 8;
    autoTable(doc, {
      startY,
      head: [['SKU', 'Product', 'Qty Returned', 'Restock', 'Credit Amount']],
      body: creditNote.items.map((item) => [
        item.sku.code,
        item.sku.product.name,
        item.quantity,
        item.restock ? 'Yes' : 'No',
        fmtMoney(item.creditPaise, font),
      ]),
      styles: { font, fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
    });
  }

  addPageFooters(doc, font, profile);
  doc.save(`${creditNote.creditNoteNumber}.pdf`);
}

export async function downloadReportPdf(
  title: string,
  columns: Array<{ header: string; key: string; isPaise?: boolean }>,
  rows: Array<Record<string, unknown>>,
  profile: ApiCompanyProfile = DEFAULT_COMPANY,
  subtitle = ''
) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const font = await setupPdfFont(doc);
  drawCompanyHeader(doc, font, profile, title.toUpperCase(), subtitle || `${rows.length} rows`);

  autoTable(doc, {
    startY: 36,
    head: [columns.map((c) => c.header)],
    body: rows.map((row) =>
      columns.map((c) =>
        c.isPaise ? fmtMoney(String(row[c.key] ?? '0'), font) : String(row[c.key] ?? '—')
      )
    ),
    styles: { font, fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [6, 95, 70], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 251] },
  });

  addPageFooters(doc, font, profile);
  doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

export function downloadWorkbookXlsx(
  sheetName: string,
  metaLines: string[][],
  rows: Array<Record<string, unknown>>,
  fileName: string
) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(metaLines);
  if (rows.length > 0) {
    XLSX.utils.sheet_add_json(ws, rows, { origin: `A${metaLines.length + 2}`, skipHeader: false });
    const keys = Object.keys(rows[0]);
    ws['!cols'] = keys.map((k) => {
      let max = k.length + 2;
      for (const r of rows) max = Math.max(max, Math.min(48, String(r[k] ?? '').length + 2));
      return { wch: max };
    });
  }
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, fileName);
}

export function exportDealersDirectoryApiXlsx(parties: ApiParty[], outstandingById: Map<string, string>) {
  const rows = parties.map((p) => ({
    'Dealer Code': sanitizeCell(p.dealerCode),
    'Business Name': sanitizeCell(p.businessName),
    'Dealer Type': sanitizeCell(p.dealerType),
    'Pricing Category': sanitizeCell(p.pricingCategory),
    City: sanitizeCell(p.city ?? ''),
    State: sanitizeCell(p.state ?? ''),
    Mobile: sanitizeCell(p.mobile ?? ''),
    GSTIN: sanitizeCell(p.gstin ?? ''),
    'Assigned Employee': sanitizeCell(p.employee?.name ?? ''),
    'Credit Limit (INR)': paiseStrToRupeesNum(p.creditLimitPaise),
    'Outstanding (INR)': paiseStrToRupeesNum(outstandingById.get(p.id) ?? '0'),
    Status: p.active ? 'Active' : 'Inactive',
  }));
  downloadWorkbookXlsx(
    'Dealers',
    [['MSR AROMA PRIVATE LIMITED — Dealer Directory'], [`Exported: ${new Date().toLocaleString('en-IN')}`]],
    rows,
    'msr-dealers-directory.xlsx'
  );
}

export function exportPriceListApiXlsx(skus: CatalogSku[], priceHistory: CatalogPriceHistoryEntry[]) {
  const rows = skus.map((s) => {
    const latest = priceHistory.find((h) => h.sku.id === s.id);
    return {
      'SKU Code': sanitizeCell(s.code),
      Product: sanitizeCell(s.product.name),
      'Pack Size': sanitizeCell(s.packSize),
      'MRP (INR)': paiseStrToRupeesNum(s.mrpPaise),
      'Latest Channel': sanitizeCell(latest?.priceList.channel ?? '—'),
      'Latest Price (INR)': latest ? paiseStrToRupeesNum(latest.newPaise) : 0,
      'Effective From': latest ? new Date(latest.priceList.effectiveFrom).toLocaleDateString('en-IN') : '—',
      Status: s.active ? 'Active' : 'Inactive',
    };
  });
  downloadWorkbookXlsx(
    'Price List',
    [['MSR AROMA PRIVATE LIMITED — SKU & Price List'], [`Exported: ${new Date().toLocaleString('en-IN')}`]],
    rows,
    'msr-product-price-list.xlsx'
  );
}

export function exportInventoryBalancesApiXlsx(balances: ApiStockBalance[]) {
  const rows = balances.map((b) => ({
    Warehouse: sanitizeCell(`${b.warehouse.code} · ${b.warehouse.name}`),
    'SKU Code': sanitizeCell(b.sku.code),
    Product: sanitizeCell(b.sku.product.name),
    Batch: sanitizeCell(b.batchNo || 'Default'),
    'Expiry Date': b.expiryDate ? new Date(b.expiryDate).toLocaleDateString('en-IN') : '—',
    Available: Number(b.quantity),
    Quarantined: Number(b.quarantinedQuantity ?? 0),
    Damaged: Number(b.damagedQuantity ?? 0),
    Expired: Number(b.expiredQuantity ?? 0),
    'Reorder Level': Number(b.reorderLevel ?? b.sku.reorderLevel ?? 0),
  }));
  downloadWorkbookXlsx(
    'Inventory',
    [['MSR AROMA PRIVATE LIMITED — Inventory Balances'], [`Exported: ${new Date().toLocaleString('en-IN')}`]],
    rows,
    'msr-inventory-balances.xlsx'
  );
}
