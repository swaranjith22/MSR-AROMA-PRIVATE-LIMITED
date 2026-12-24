import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateIN } from '@/lib/formatters';
import { formatPaiseINR } from '@/lib/money';
import { AccountLedgerRow, ComputedDealerFinancials } from '@/types/dealers';

let cachedFonts: { regularBase64: string; boldBase64: string } | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function loadDejaVuFonts(): Promise<{ regularBase64: string; boldBase64: string } | null> {
  if (cachedFonts) return cachedFonts;
  if (typeof window === 'undefined') return null;

  try {
    const [regRes, boldRes] = await Promise.all([
      fetch('/fonts/DejaVuSans.ttf'),
      fetch('/fonts/DejaVuSans-Bold.ttf'),
    ]);
    if (!regRes.ok || !boldRes.ok) return null;
    const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()]);
    cachedFonts = {
      regularBase64: arrayBufferToBase64(regBuf),
      boldBase64: arrayBufferToBase64(boldBuf),
    };
    return cachedFonts;
  } catch {
    return null;
  }
}

export async function generateDealerStatementPdfDoc(
  financials: ComputedDealerFinancials,
  ledger: {
    openingBroughtForwardPaise: number;
    rows: AccountLedgerRow[];
    totalDebitPaise: number;
    totalCreditPaise: number;
    closingBalancePaise: number;
  },
  fromDate: string,
  toDate: string
): Promise<jsPDF> {
  const { dealer } = financials;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const fonts = await loadDejaVuFonts();
  let fontFamily = 'helvetica';
  if (fonts) {
    doc.addFileToVFS('DejaVuSans.ttf', fonts.regularBase64);
    doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
    doc.addFileToVFS('DejaVuSans-Bold.ttf', fonts.boldBase64);
    doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');
    fontFamily = 'DejaVuSans';
  }

  const fmtCurrency = (paise: number) => {
    const raw = formatPaiseINR(paise);
    return fontFamily === 'DejaVuSans' ? raw : raw.replace('₹', 'Rs.');
  };

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const generatedStamp = `24/12/2026 ${new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })}`;

  // Forest green header banner (#071F1B)
  doc.setFillColor(7, 31, 27);
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Monogram Box
  doc.setFillColor(6, 95, 70);
  doc.setDrawColor(212, 168, 83);
  doc.roundedRect(14, 7, 16, 16, 2, 2, 'FD');
  doc.setTextColor(255, 255, 255);
  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(10);
  doc.text('MSR', 22, 16.5, { align: 'center' });

  // Company Title & Tagline
  doc.setFontSize(14);
  doc.text('MSR AROMA PRIVATE LIMITED', 35, 13.5);
  doc.setTextColor(212, 168, 83);
  doc.setFontSize(8.5);
  doc.text('PURITY IS OUR PROMISE · INDIAN SPICES & FMCG', 35, 19);
  doc.setTextColor(203, 213, 225);
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(7.5);
  doc.text('Corporate HQ: Hyderabad, Telangana (Demonstration Document Only)', 35, 25);

  // Right Document Heading
  doc.setTextColor(255, 255, 255);
  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(12);
  doc.text('ACCOUNT STATEMENT', pageWidth - 14, 14, { align: 'right' });
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(212, 168, 83);
  doc.text(
    `Period: ${formatDateIN(fromDate)} – ${formatDateIN(toDate)}`,
    pageWidth - 14,
    20,
    { align: 'right' }
  );
  doc.setTextColor(203, 213, 225);
  doc.text('DEMO PROTOTYPE STATEMENT', pageWidth - 14, 25, { align: 'right' });

  // Dealer Metadata Block
  doc.setTextColor(16, 24, 40);
  doc.setFillColor(248, 250, 251);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(14, 39, pageWidth - 28, 29, 2, 2, 'FD');

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(10);
  doc.text(`${dealer.businessName} (${dealer.dealerCode})`, 18, 46);
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(102, 112, 133);
  doc.text(`Type: ${dealer.dealerType} · Status: ${dealer.status}`, 18, 51);
  doc.text(`Address: ${dealer.billingAddress}, ${dealer.city}, ${dealer.state} - ${dealer.pincode}`, 18, 56);
  doc.text(`Contact: ${dealer.contactPerson} · ${dealer.mobile} · ${dealer.email}`, 18, 61);
  doc.text(`Assigned Executive: ${dealer.assignedEmployeeName} (${dealer.territory})`, pageWidth - 18, 46, {
    align: 'right',
  });
  doc.text(
    `Credit Limit: ${fmtCurrency(financials.effectiveCreditLimitPaise)} · Terms: ${dealer.paymentTerms}`,
    pageWidth - 18,
    51,
    { align: 'right' }
  );

  // Financial Summary Cards Strip
  const summaryBoxes = [
    { label: 'Opening Balance', value: fmtCurrency(ledger.openingBroughtForwardPaise) },
    { label: 'Total Billed', value: fmtCurrency(financials.totalBilledPaise) },
    { label: 'Total Paid', value: fmtCurrency(financials.totalPaidPaise) },
    { label: 'Total Returns', value: fmtCurrency(financials.totalReturnsPaise) },
    { label: 'Closing Outstanding', value: fmtCurrency(ledger.closingBalancePaise) },
  ];
  const boxGap = 2.5;
  const boxWidth = (pageWidth - 28 - boxGap * 4) / 5;

  summaryBoxes.forEach((b, idx) => {
    const x = 14 + idx * (boxWidth + boxGap);
    doc.setFillColor(idx === 4 ? 236 : 255, idx === 4 ? 253 : 255, idx === 4 ? 245 : 255);
    doc.setDrawColor(idx === 4 ? 6 : 229, idx === 4 ? 95 : 231, idx === 4 ? 70 : 235);
    doc.roundedRect(x, 72, boxWidth, 16, 1.5, 1.5, 'FD');

    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(7);
    doc.setTextColor(102, 112, 133);
    doc.text(b.label, x + 2.5, 77);

    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(idx === 4 ? 6 : 16, idx === 4 ? 95 : 24, idx === 4 ? 70 : 40);
    doc.text(b.value, x + 2.5, 84);
  });

  // Ledger Table with repeating headers
  const tableBody = ledger.rows.map((r) => [
    formatDateIN(r.date),
    r.txnNumber,
    r.description,
    r.debitPaise > 0 ? fmtCurrency(r.debitPaise) : '—',
    r.creditPaise > 0 ? fmtCurrency(r.creditPaise) : '—',
    r.runningBalancePaise < 0
      ? `Cr ${fmtCurrency(Math.abs(r.runningBalancePaise))}`
      : fmtCurrency(r.runningBalancePaise),
    r.employeeName,
  ]);

  tableBody.push([
    'CLOSING',
    '',
    'Closing Balance Summary (Approved Transactions Only)',
    fmtCurrency(ledger.totalDebitPaise),
    fmtCurrency(ledger.totalCreditPaise),
    ledger.closingBalancePaise < 0
      ? `Cr ${fmtCurrency(Math.abs(ledger.closingBalancePaise))}`
      : fmtCurrency(ledger.closingBalancePaise),
    '',
  ]);

  autoTable(doc, {
    startY: 93,
    head: [['Date', 'Txn No.', 'Description', 'Debit', 'Credit', 'Balance', 'Employee']],
    body: tableBody,
    theme: 'grid',
    showHead: 'everyPage',
    styles: {
      font: fontFamily,
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [16, 24, 40],
      lineColor: [229, 231, 235],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [6, 95, 70],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 22 },
      2: { cellWidth: 54 },
      3: { halign: 'right', cellWidth: 21 },
      4: { halign: 'right', cellWidth: 21 },
      5: { halign: 'right', cellWidth: 22 },
      6: { cellWidth: 20 },
    },
    didParseCell: (data) => {
      if (data.row.index === tableBody.length - 1) {
        data.cell.styles.fillColor = [240, 253, 244];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawPage: () => {
      // Watermark
      doc.saveGraphicsState();
      doc.setTextColor(210, 214, 220);
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(28);
      doc.text('DEMO PROTOTYPE DOCUMENT', pageWidth / 2, pageHeight / 2, {
        align: 'center',
        angle: 35,
      });
      doc.restoreGraphicsState();
    },
  });

  // Page X of Y + Generation Date & Time + Closing Balance Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(102, 112, 133);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);
    doc.text(`Generated: ${generatedStamp} · Demo Statement (No Statutory GST Claim)`, 14, pageHeight - 8);
    doc.text(
      `Closing Balance: ${fmtCurrency(ledger.closingBalancePaise)} · Page ${p} of ${totalPages}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  return doc;
}

export async function downloadDealerStatementPdf(
  financials: ComputedDealerFinancials,
  ledger: Parameters<typeof generateDealerStatementPdfDoc>[1],
  fromDate: string,
  toDate: string
) {
  const doc = await generateDealerStatementPdfDoc(financials, ledger, fromDate, toDate);
  doc.save(`Account_Statement_${financials.dealer.dealerCode}.pdf`);
}

export async function createDealerStatementBlobUrl(
  financials: ComputedDealerFinancials,
  ledger: Parameters<typeof generateDealerStatementPdfDoc>[1],
  fromDate: string,
  toDate: string
): Promise<string> {
  const doc = await generateDealerStatementPdfDoc(financials, ledger, fromDate, toDate);
  return doc.output('bloburl').toString();
}
