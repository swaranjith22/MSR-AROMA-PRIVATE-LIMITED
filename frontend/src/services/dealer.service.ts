import { ASSIGNED_DEALERS } from '@/data/mock-employee-data';
import { subPaise, sumPaise } from '@/lib/money';
import { ApprovalRequestRecord } from '@/types/approvals';
import { DemoAccount } from '@/types/auth';
import {
  AccountLedgerRow,
  BaseDealerTxnKind,
  ComputedDealerFinancials,
  DealerLedgerSourceTxn,
  DealerRecord,
  DealerSkuLineMock,
  DealerSkuSummaryRow,
} from '@/types/dealers';

export function getAuthorizedDealersForUser(
  dealers: DealerRecord[],
  user: DemoAccount | null
): DealerRecord[] {
  if (!user) return [];
  if (
    user.role === 'SUPER_ADMIN' ||
    user.role === 'ADMIN' ||
    user.role === 'GENERAL_MANAGER' ||
    user.role === 'ACCOUNTANT' ||
    user.role === 'CA'
  ) {
    return dealers;
  }
  if (user.role === 'SALES_MANAGER') {
    return dealers.filter((d) => d.state === 'Telangana' || d.state === 'Andhra Pradesh');
  }
  if (user.role === 'SALES_EMPLOYEE') {
    return dealers.filter((d) => d.assignedEmployeeAccountId === user.id);
  }
  if (user.role === 'DISTRIBUTOR' || user.role === 'SUPER_STOCKIST' || user.role === 'RETAILER') {
    return dealers.filter((d) => d.id === 'dlr-a-1');
  }
  return [];
}

export function canUserAccessDealer(dealer: DealerRecord, user: DemoAccount | null): boolean {
  if (!user) return false;
  return getAuthorizedDealersForUser([dealer], user).length > 0;
}

/**
 * Prevent circular parent-child hierarchy (A -> B -> A or self-parent).
 */
export function wouldCreateCircularHierarchy(
  dealerId: string | undefined,
  proposedParentId: string | undefined,
  allDealers: DealerRecord[]
): boolean {
  if (!dealerId || !proposedParentId) return false;
  if (dealerId === proposedParentId) return true;

  const byId = new Map(allDealers.map((d) => [d.id, d]));
  const visited = new Set<string>([dealerId]);
  let cursor: string | undefined = proposedParentId;

  while (cursor) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    const parent = byId.get(cursor);
    if (!parent) break;
    cursor = parent.parentDistributorId ?? parent.parentSuperStockistId;
  }
  return false;
}

export function generateNextDealerCode(dealers: DealerRecord[]): string {
  let maxNum = 0;
  for (const d of dealers) {
    const match = /^MSR-D(\d+)$/i.exec(d.dealerCode);
    if (match) {
      maxNum = Math.max(maxNum, Number(match[1]));
    }
  }
  return `MSR-D${String(maxNum + 1).padStart(4, '0')}`;
}

function mapApprovalToDealerTxn(
  req: ApprovalRequestRecord,
  dealerId: string
): DealerLedgerSourceTxn | null {
  if (req.category === 'Bill Approvals' || (req.category === 'Discount Approvals' && req.details.kind === 'bill')) {
    const skuLines: DealerSkuLineMock[] =
      req.details.kind === 'bill'
        ? req.details.lines.map((l) => {
            const nameRaw = l.productName.replace(/^MSR\s+/i, '');
            const matchedProduct = (
              [
                'Chilli Powder',
                'Haldi Powder',
                'Coriander Powder',
                'Jeera Powder',
                'Chicken Masala',
                'Mutton Masala',
                'Garam Masala',
              ] as const
            ).find((p) => nameRaw.toLowerCase().includes(p.toLowerCase())) ?? 'Chilli Powder';

            const matchedPack = (['50g', '100g', '200g', '500g', '1kg'] as const).find((pk) =>
              l.productName.toLowerCase().includes(pk)
            ) ?? '500g';

            return {
              skuCode: l.sku,
              productName: matchedProduct,
              packSize: matchedPack,
              quantityPurchased: l.quantity,
              quantityReturned: 0,
              unitRatePaise: l.requestedRatePaise,
              taxablePaise: l.taxablePaise,
              discountPaise: l.discountPaise,
              gstPaise: l.gstPaise,
              lineTotalPaise: l.finalTotalPaise,
            };
          })
        : [];

    const invStatus =
      req.status === 'Approved'
        ? 'Approved'
        : req.status === 'Rejected'
        ? 'Rejected'
        : 'Pending';

    return {
      id: `ap-${req.id}`,
      dealerId,
      txnNumber: req.requestId,
      date: req.submissionDate,
      kind: 'INVOICE',
      description: req.remarks || req.requestTypeLabel,
      referenceNo: req.requestId,
      amountPaise: req.amountPaise,
      taxablePaise: req.details.kind === 'bill' ? req.details.taxablePaise : req.amountPaise,
      discountPaise: req.details.kind === 'bill' ? req.details.discountPaise : 0,
      gstPaise: req.details.kind === 'bill' ? req.details.gstPaise : 0,
      employeeAccountId: req.submittedByAccountId,
      employeeName: req.submittedByName,
      approvalStatus: invStatus,
      paymentStatus: invStatus === 'Approved' ? 'Unpaid' : undefined,
      skuLines,
    };
  }

  if (req.category === 'Payment Approvals' && req.details.kind === 'payment') {
    const appStatus =
      req.status === 'Approved'
        ? 'Approved'
        : req.status === 'Rejected'
        ? 'Rejected'
        : 'Pending';

    return {
      id: `ap-${req.id}`,
      dealerId,
      txnNumber: req.requestId,
      date: req.details.collectionDate || req.submissionDate,
      kind: 'PAYMENT',
      description: `${req.details.paymentMode} collection (${req.details.transactionReference})`,
      referenceNo: req.details.transactionReference,
      amountPaise: req.amountPaise,
      paymentMode: req.details.paymentMode,
      chequeStatus: req.details.chequeStatus,
      employeeAccountId: req.submittedByAccountId,
      employeeName: req.submittedByName,
      approvalStatus: appStatus,
    };
  }

  if (req.category === 'Sales Returns' && req.details.kind === 'sales_return') {
    return {
      id: `ap-${req.id}`,
      dealerId,
      txnNumber: req.requestId,
      date: req.submissionDate,
      kind: 'SALES_RETURN',
      description: `Sales return (${req.details.originalInvoiceNo}): ${req.details.returnReason}`,
      referenceNo: req.details.originalInvoiceNo,
      amountPaise: req.amountPaise,
      employeeAccountId: req.submittedByAccountId,
      employeeName: req.submittedByName,
      approvalStatus:
        req.status === 'Approved'
          ? 'Approved'
          : req.status === 'Rejected'
          ? 'Rejected'
          : 'Pending',
    };
  }

  if (req.category === 'Credit Notes' && req.details.kind === 'credit_note') {
    return {
      id: `ap-${req.id}`,
      dealerId,
      txnNumber: req.requestId,
      date: req.submissionDate,
      kind: 'CREDIT_NOTE',
      description: `Credit Note (${req.details.relatedInvoiceNo}): ${req.details.reason}`,
      referenceNo: req.details.relatedInvoiceNo,
      amountPaise: req.amountPaise,
      employeeAccountId: req.submittedByAccountId,
      employeeName: req.submittedByName,
      approvalStatus:
        req.status === 'Approved'
          ? 'Approved'
          : req.status === 'Rejected'
          ? 'Rejected'
          : 'Pending',
    };
  }

  return null;
}

export function computeDealerFinancials(
  dealer: DealerRecord,
  approvalRequests: ApprovalRequestRecord[],
  dealerTransactions: DealerLedgerSourceTxn[],
  caApprovedOnly = false
): ComputedDealerFinancials {
  // Merge Approval Centre requests linked to this dealer
  const matchingApprovals = approvalRequests.filter(
    (r) =>
      r.dealerOrSupplierId === dealer.id ||
      r.dealerOrSupplierName.toLowerCase() === dealer.businessName.toLowerCase()
  );

  // Check for approved or pending credit limit change requests
  const approvedLimitChanges = matchingApprovals.filter(
    (r) =>
      r.category === 'Credit Limit Changes' &&
      r.status === 'Approved' &&
      r.details.kind === 'credit_limit'
  );
  const latestApprovedLimit =
    approvedLimitChanges.length > 0 && approvedLimitChanges[0].details.kind === 'credit_limit'
      ? approvedLimitChanges[0].details.requestedCreditLimitPaise
      : dealer.creditLimitPaise;

  const pendingLimitReq = matchingApprovals.find(
    (r) =>
      r.category === 'Credit Limit Changes' &&
      (r.status === 'Pending' || r.status === 'Resubmitted') &&
      r.details.kind === 'credit_limit'
  );

  const approvalTxns = matchingApprovals
    .map((r) => mapApprovalToDealerTxn(r, dealer.id))
    .filter((t): t is DealerLedgerSourceTxn => t !== null);

  const baseTxns = dealerTransactions.filter((t) => t.dealerId === dealer.id);
  const seenTxnNumbers = new Set(approvalTxns.map((t) => t.txnNumber));
  const merged = [...approvalTxns, ...baseTxns.filter((b) => !seenTxnNumbers.has(b.txnNumber))];

  // Deduplicate if a Credit Note explicitly references an already counted Sales Return
  const returnNumbers = new Set(
    merged.filter((t) => t.kind === 'SALES_RETURN').map((t) => t.txnNumber)
  );
  const deduped = merged.filter(
    (t) => !(t.kind === 'CREDIT_NOTE' && t.linkedReturnId && returnNumbers.has(t.linkedReturnId))
  );

  const visibleAll = caApprovedOnly
    ? deduped.filter((t) => t.approvalStatus === 'Approved')
    : deduped;

  // Balance calculation from dealer.openingBalanceDate onward
  const activePeriodApproved = visibleAll.filter(
    (t) => t.approvalStatus === 'Approved' && t.date >= dealer.openingBalanceDate
  );
  const pendingTxns = visibleAll.filter((t) => t.approvalStatus === 'Pending');

  const billedPaise = sumPaise(
    activePeriodApproved.filter((t) => t.kind === 'INVOICE' || t.kind === 'DEBIT_ADJUSTMENT').map((t) => t.amountPaise)
  );
  const paidPaise = sumPaise(
    activePeriodApproved
      .filter((t) => {
        if (t.kind !== 'PAYMENT') return false;
        // Cheque payments reduce outstanding ONLY when Cleared (already enforced via approvalStatus === 'Approved')
        if (t.paymentMode === 'Cheque' && t.chequeStatus && t.chequeStatus !== 'Cleared') {
          return false;
        }
        return true;
      })
      .map((t) => t.amountPaise)
  );
  const returnsPaise = sumPaise(
    activePeriodApproved
      .filter((t) => t.kind === 'SALES_RETURN' || t.kind === 'CREDIT_NOTE' || t.kind === 'CREDIT_ADJUSTMENT')
      .map((t) => t.amountPaise)
  );

  const outstandingPaise =
    dealer.openingBalancePaise + billedPaise - paidPaise - returnsPaise;

  const pendingInvoicesPaise = sumPaise(
    pendingTxns.filter((t) => t.kind === 'INVOICE').map((t) => t.amountPaise)
  );
  const pendingPaymentsPaise = sumPaise(
    pendingTxns.filter((t) => t.kind === 'PAYMENT').map((t) => t.amountPaise)
  );

  const availableCreditPaise = subPaise(latestApprovedLimit, outstandingPaise);
  const exceededByPaise = outstandingPaise > latestApprovedLimit ? subPaise(outstandingPaise, latestApprovedLimit) : 0;
  const utilizationPct =
    latestApprovedLimit > 0
      ? Math.round((Math.max(0, outstandingPaise) / latestApprovedLimit) * 1000) / 10
      : 0;

  const creditHealthStatus: ComputedDealerFinancials['creditHealthStatus'] =
    exceededByPaise > 0
      ? 'Limit Exceeded'
      : utilizationPct >= 80
      ? 'Approaching Limit'
      : 'Normal';

  const approvedPaymentsSorted = visibleAll
    .filter((t) => t.approvalStatus === 'Approved' && t.kind === 'PAYMENT')
    .sort((a, b) => b.date.localeCompare(a.date));

  const allSortedDesc = [...visibleAll].sort((a, b) => b.date.localeCompare(a.date));

  const overdueAmountPaise =
    dealer.overdueDays > 0 && outstandingPaise > 0 ? outstandingPaise : 0;

  // Assign contextual invoice payment status for UI badges
  let remainingPaidPool = paidPaise;
  const chronologicalInvoices = [...activePeriodApproved]
    .filter((t) => t.kind === 'INVOICE')
    .sort((a, b) => a.date.localeCompare(b.date));
  const invoicePaidMap = new Map<string, number>();

  // If dealer has opening balance positive, payments first settle opening balance if older
  let openingToCover = Math.max(0, dealer.openingBalancePaise);
  if (remainingPaidPool > 0 && openingToCover > 0) {
    const usedForOpening = Math.min(remainingPaidPool, openingToCover);
    remainingPaidPool -= usedForOpening;
  }

  for (const inv of chronologicalInvoices) {
    const allocated = Math.min(inv.amountPaise, Math.max(0, remainingPaidPool));
    invoicePaidMap.set(inv.id, allocated);
    remainingPaidPool -= allocated;
  }

  const enrichedTransactions = visibleAll
    .map((t) => {
      if (t.kind !== 'INVOICE') return t;
      if (t.approvalStatus !== 'Approved') return t;
      const paidForThis = invoicePaidMap.get(t.id) ?? 0;
      const status: DealerLedgerSourceTxn['paymentStatus'] =
        paidForThis >= t.amountPaise
          ? 'Paid'
          : paidForThis > 0
          ? dealer.overdueDays > 0
            ? 'Overdue'
            : 'Partially Paid'
          : dealer.overdueDays > 0
          ? 'Overdue'
          : 'Unpaid';
      return {
        ...t,
        paidTowardsInvoicePaise: paidForThis,
        paymentStatus: status,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  return {
    dealer,
    effectiveCreditLimitPaise: latestApprovedLimit,
    openingBalancePaise: dealer.openingBalancePaise,
    totalBilledPaise: billedPaise,
    totalPaidPaise: paidPaise,
    totalReturnsPaise: returnsPaise,
    outstandingPaise,
    overdueAmountPaise,
    availableCreditPaise,
    exceededByPaise,
    creditUtilizationPct: utilizationPct,
    creditHealthStatus,
    pendingInvoicesPaise,
    pendingPaymentsPaise,
    lastPaymentDate: approvedPaymentsSorted[0]?.date,
    lastTransactionDate: allSortedDesc[0]?.date,
    transactions: enrichedTransactions,
    pendingTransactions: pendingTxns,
    pendingCreditLimitRequest:
      pendingLimitReq && pendingLimitReq.details.kind === 'credit_limit'
        ? {
            id: pendingLimitReq.id,
            requestId: pendingLimitReq.requestId,
            requestedLimitPaise: pendingLimitReq.details.requestedCreditLimitPaise,
            requestedBy: pendingLimitReq.submittedByName,
            date: pendingLimitReq.submissionDate,
          }
        : undefined,
  };
}

/**
 * Chronological Account Ledger with exact Opening Balance Brought Forward when filtered by From Date.
 */
export function buildDealerAccountLedger(
  financials: ComputedDealerFinancials,
  options: {
    fromDate?: string;
    toDate?: string;
    txnType?: BaseDealerTxnKind | 'ALL';
    employee?: string;
    searchQuery?: string;
  }
): {
  openingBroughtForwardPaise: number;
  rows: AccountLedgerRow[];
  totalDebitPaise: number;
  totalCreditPaise: number;
  closingBalancePaise: number;
} {
  const { dealer, transactions } = financials;
  const from = options.fromDate || dealer.openingBalanceDate;
  const to = options.toDate || '2027-03-31';

  const approvedChrono = [...transactions]
    .filter((t) => t.approvalStatus === 'Approved')
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  // Calculate opening brought forward from dealer.openingBalanceDate up to `from`
  let broughtForwardPaise = dealer.openingBalancePaise;
  for (const txn of approvedChrono) {
    if (txn.date >= dealer.openingBalanceDate && txn.date < from) {
      if (txn.kind === 'INVOICE' || txn.kind === 'DEBIT_ADJUSTMENT') {
        broughtForwardPaise += txn.amountPaise;
      } else {
        broughtForwardPaise -= txn.amountPaise;
      }
    }
  }

  // If filtering strictly BEFORE openingBalanceDate (e.g. Nov 2026 historical view), compute historical opening cleanly
  if (from < dealer.openingBalanceDate) {
    broughtForwardPaise = 0;
  }

  const inPeriod = approvedChrono.filter(
    (t) => t.date >= from && t.date <= to
  );

  let runningBalance = broughtForwardPaise;
  let totalDebit = Math.max(0, broughtForwardPaise);
  let totalCredit = broughtForwardPaise < 0 ? Math.abs(broughtForwardPaise) : 0;

  const q = (options.searchQuery ?? '').trim().toLowerCase();

  const rows: AccountLedgerRow[] = [];

  // Opening Balance B/F row
  rows.push({
    id: 'row-opening-bf',
    date: from,
    txnNumber: 'OPEN-BF',
    description:
      broughtForwardPaise >= 0
        ? 'Opening Debit Balance Brought Forward'
        : 'Opening Credit Advance Brought Forward',
    referenceNo: 'B/F',
    debitPaise: broughtForwardPaise >= 0 ? broughtForwardPaise : 0,
    creditPaise: broughtForwardPaise < 0 ? Math.abs(broughtForwardPaise) : 0,
    runningBalancePaise: broughtForwardPaise,
    employeeName: dealer.assignedEmployeeName,
    kind: 'OPENING_BF',
  });

  for (const txn of inPeriod) {
    const isDebit = txn.kind === 'INVOICE' || txn.kind === 'DEBIT_ADJUSTMENT';
    const debitPaise = isDebit ? txn.amountPaise : 0;
    const creditPaise = isDebit ? 0 : txn.amountPaise;

    runningBalance = runningBalance + debitPaise - creditPaise;
    totalDebit += debitPaise;
    totalCredit += creditPaise;

    if (options.txnType && options.txnType !== 'ALL' && txn.kind !== options.txnType) {
      continue;
    }
    if (options.employee && options.employee !== 'ALL' && txn.employeeName !== options.employee) {
      continue;
    }
    if (
      q &&
      !txn.txnNumber.toLowerCase().includes(q) &&
      !txn.description.toLowerCase().includes(q) &&
      !txn.referenceNo.toLowerCase().includes(q)
    ) {
      continue;
    }

    rows.push({
      id: `lrow-${txn.id}`,
      date: txn.date,
      txnNumber: txn.txnNumber,
      description: txn.description,
      referenceNo: txn.referenceNo,
      debitPaise,
      creditPaise,
      runningBalancePaise: runningBalance,
      employeeName: txn.employeeName,
      kind: txn.kind,
      sourceTxn: txn,
    });
  }

  return {
    openingBroughtForwardPaise: broughtForwardPaise,
    rows,
    totalDebitPaise: totalDebit,
    totalCreditPaise: totalCredit,
    closingBalancePaise: runningBalance,
  };
}

export function buildDealerSkuAnalysis(
  financials: ComputedDealerFinancials
): DealerSkuSummaryRow[] {
  const map = new Map<string, DealerSkuSummaryRow>();

  for (const txn of financials.transactions) {
    if (txn.approvalStatus !== 'Approved' || txn.kind !== 'INVOICE' || !txn.skuLines) {
      continue;
    }
    for (const line of txn.skuLines) {
      const key = `${line.productName}::${line.packSize}`;
      const existing = map.get(key) ?? {
        skuCode: line.skuCode,
        productName: line.productName,
        packSize: line.packSize,
        quantityPurchased: 0,
        quantityReturned: 0,
        netQuantity: 0,
        avgSellingPricePaise: line.unitRatePaise,
        totalSalesValuePaise: 0,
        lastPurchaseDate: txn.date,
      };
      existing.quantityPurchased += line.quantityPurchased;
      existing.quantityReturned += line.quantityReturned;
      existing.netQuantity = existing.quantityPurchased - existing.quantityReturned;
      existing.totalSalesValuePaise += line.lineTotalPaise;
      existing.avgSellingPricePaise =
        existing.quantityPurchased > 0
          ? Math.round(existing.totalSalesValuePaise / existing.quantityPurchased)
          : line.unitRatePaise;
      if (txn.date > existing.lastPurchaseDate) {
        existing.lastPurchaseDate = txn.date;
      }
      map.set(key, existing);
    }
  }

  // Fallback synthetic SKU lines derived from approved invoice amounts if no granular line items exist
  if (map.size === 0 && financials.totalBilledPaise > 0) {
    const firstApprovedInv = financials.transactions.find(
      (t) => t.approvalStatus === 'Approved' && t.kind === 'INVOICE'
    );
    const qty = Math.max(10, Math.round(financials.totalBilledPaise / 11500));
    map.set('Chilli Powder::500g', {
      skuCode: 'MSR-CP-500G',
      productName: 'Chilli Powder',
      packSize: '500g',
      quantityPurchased: qty,
      quantityReturned: 0,
      netQuantity: qty,
      avgSellingPricePaise: Math.round(financials.totalBilledPaise / qty),
      totalSalesValuePaise: financials.totalBilledPaise,
      lastPurchaseDate: firstApprovedInv?.date ?? '2026-12-20',
    });
  }

  return Array.from(map.values()).sort(
    (a, b) => b.totalSalesValuePaise - a.totalSalesValuePaise
  );
}

export const LEGACY_EMPLOYEE_DEALERS = ASSIGNED_DEALERS;
