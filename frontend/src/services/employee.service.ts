import { DEMO_ACCOUNTS } from '@/constants/roles';
import {
  ASSIGNED_DEALERS,
  EMPLOYEE_MONTHLY_HISTORY,
  EMPLOYEE_SKU_SALES,
  INITIAL_EMPLOYEE_ENTRIES,
} from '@/data/mock-employee-data';
import { fromPaise, toPaise } from '@/lib/money';
import { ApprovalRequestRecord } from '@/types/approvals';
import {
  ApprovalTimelineEvent,
  AssignedDealerRecord,
  EmployeeDatePreset,
  EmployeeMonthlyHistoryPoint,
  EmployeeSkuSaleRecord,
  EmployeeSubmissionStatus,
  EmployeeTargetSummary,
  EmployeeTransactionEntry,
  EmployeeTxnType,
  SpicePackSize,
} from '@/types/erp';

const TODAY_ISO = '2026-12-24';
const YESTERDAY_ISO = '2026-12-23';

export function isDateInEmployeeRange(
  dateStr: string,
  preset: EmployeeDatePreset,
  customFrom: string,
  customTo: string
): boolean {
  switch (preset) {
    case 'today':
      return dateStr === TODAY_ISO;
    case 'yesterday':
      return dateStr === YESTERDAY_ISO;
    case 'this_week':
      return dateStr >= '2026-12-21' && dateStr <= TODAY_ISO;
    case 'this_month':
      return dateStr >= '2026-12-01' && dateStr <= '2026-12-31';
    case 'last_month':
      return dateStr >= '2026-11-01' && dateStr <= '2026-11-30';
    case 'financial_year':
      return dateStr >= '2026-04-01' && dateStr <= '2027-03-31';
    case 'all_time':
      return true;
    case 'custom': {
      const from = customFrom || '2026-12-01';
      const to = customTo || TODAY_ISO;
      return dateStr >= from && dateStr <= to;
    }
    default:
      return true;
  }
}

export interface DealerWithBalances extends AssignedDealerRecord {
  approvedSales: number;
  pendingBills: number;
  approvedCollections: number;
  pendingCollections: number;
  approvedReturns: number;
  officialOutstanding: number;
}

export interface EmployeeDashboardSnapshot {
  accountId: string;
  targetSummary: EmployeeTargetSummary;
  kpis: {
    approvedSales: number;
    pendingBills: number;
    approvedCollections: number;
    officialOutstanding: number;
    paymentsSubmitted: number;
    pendingCollections: number;
    totalDealers: number;
    salesReturns: number;
    todaysSales: number;
    thisMonthSales: number;
  };
  dealers: DealerWithBalances[];
  filteredEntries: EmployeeTransactionEntry[];
  allEmployeeEntries: EmployeeTransactionEntry[];
  salesTrend: { period: string; sales: number; collections: number }[];
  productWiseSales: { product: string; netSales: number; packets: number; weightKg: number }[];
  monthlyHistory: EmployeeMonthlyHistoryPoint[];
  skuSales: EmployeeSkuSaleRecord[];
}

export function buildInitialEmployeeDraftsMap(): Record<string, EmployeeTransactionEntry[]> {
  const map: Record<string, EmployeeTransactionEntry[]> = {};
  for (const acc of DEMO_ACCOUNTS.filter((a) => a.role === 'SALES_EMPLOYEE')) {
    map[acc.id] = INITIAL_EMPLOYEE_ENTRIES.filter(
      (e) => e.employeeAccountId === acc.id && e.status === 'Draft'
    );
  }
  return map;
}

export function buildInitialEmployeeEntriesMap(): Record<string, EmployeeTransactionEntry[]> {
  const map: Record<string, EmployeeTransactionEntry[]> = {};
  for (const acc of DEMO_ACCOUNTS.filter((a) => a.role === 'SALES_EMPLOYEE')) {
    map[acc.id] = INITIAL_EMPLOYEE_ENTRIES.filter((e) => e.employeeAccountId === acc.id);
  }
  return map;
}

/**
 * Derive an EmployeeTransactionEntry directly from the centralized ApprovalRequestRecord
 * so Employee Dashboard, My Submissions, and Approval Centre stay 100% synchronized.
 */
export function mapApprovalRequestToEmployeeEntry(
  req: ApprovalRequestRecord
): EmployeeTransactionEntry | null {
  let type: EmployeeTxnType | null = null;
  if (req.category === 'Bill Approvals' || (req.category === 'Discount Approvals' && req.details.kind === 'bill' && req.requestId.startsWith('INV-'))) {
    type = 'Sales Invoice';
  } else if (req.category === 'Discount Approvals') {
    type = 'Discount Request';
  } else if (req.category === 'Payment Approvals') {
    type = 'Payment Collection';
  } else if (req.category === 'Sales Returns') {
    type = 'Sales Return';
  }

  if (!type) return null;

  let status: EmployeeSubmissionStatus = 'Pending Bill Approval';
  if (req.status === 'Approved') {
    status = 'Approved';
  } else if (req.status === 'Rejected') {
    status = 'Rejected';
  } else if (req.workflowStage === 'PENDING_DISCOUNT_APPROVAL') {
    status = 'Pending Discount Approval';
  } else if (
    req.workflowStage === 'PENDING_PAYMENT_APPROVAL' ||
    req.workflowStage === 'AWAITING_CHEQUE_CLEARANCE'
  ) {
    status = 'Pending Payment Approval';
  } else if (req.workflowStage === 'DRAFT') {
    status = 'Draft';
  } else {
    status = 'Pending Bill Approval';
  }

  const timeline: ApprovalTimelineEvent[] = req.timeline.map((ev, index) => {
    const step: ApprovalTimelineEvent['step'] =
      ev.action === 'Request created'
        ? 'Created'
        : ev.action === 'Request submitted'
        ? 'Submitted'
        : ev.action === 'Resubmitted'
        ? 'Resubmitted'
        : ev.action === 'Rejected'
        ? 'Rejected'
        : ev.action === 'Approved'
        ? 'Approved'
        : 'Reviewed';

    const state: ApprovalTimelineEvent['state'] =
      ev.outcome === 'negative'
        ? 'rejected'
        : ev.action === 'Approved' || index < req.timeline.length - 1 || req.status === 'Approved'
        ? 'done'
        : 'current';

    return {
      step,
      actor: `${ev.user} (${ev.role})`,
      timestamp: `${ev.date} ${ev.time}`,
      note: ev.remarks,
      completed: ev.outcome !== 'negative',
      state,
    };
  });

  if (req.status !== 'Approved' && req.status !== 'Rejected') {
    timeline.push({
      step: 'Approved',
      actor: 'Awaiting Authorization',
      timestamp: 'Pending',
      completed: false,
      state: 'upcoming',
    });
  }

  return {
    id: req.id,
    employeeAccountId: req.submittedByAccountId,
    txnId: req.requestId,
    date: req.submissionDate,
    type,
    dealerId: req.dealerOrSupplierId ?? '',
    dealerName: req.dealerOrSupplierName,
    amount: fromPaise(req.amountPaise),
    status,
    approvalStage:
      req.status === 'Resubmitted'
        ? `Resubmitted · ${req.approvalStageLabel}`
        : req.approvalStageLabel,
    rejectionReason: req.rejectionReason,
    remarks: req.remarks,
    paymentMode:
      req.details.kind === 'payment'
        ? req.details.paymentMode === 'Bank Transfer'
          ? 'NEFT'
          : req.details.paymentMode
        : undefined,
    referenceNo:
      req.details.kind === 'payment' ? req.details.transactionReference : undefined,
    timeline,
  };
}

export function getSyncedEmployeeEntries(
  accountId: string,
  approvalRequests: ApprovalRequestRecord[],
  draftEntries: EmployeeTransactionEntry[]
): EmployeeTransactionEntry[] {
  const fromApprovals = approvalRequests
    .filter((r) => r.submittedByAccountId === accountId)
    .map(mapApprovalRequestToEmployeeEntry)
    .filter((e): e is EmployeeTransactionEntry => e !== null);

  const mergedIds = new Set(fromApprovals.map((e) => e.txnId));
  const draftsOnly = draftEntries.filter((d) => !mergedIds.has(d.txnId));
  return [...fromApprovals, ...draftsOnly].sort((a, b) => b.date.localeCompare(a.date));
}

export function getEmployeeDashboardSnapshot(
  accountId: string,
  entriesForEmployee: EmployeeTransactionEntry[],
  datePreset: EmployeeDatePreset,
  customFrom: string,
  customTo: string,
  skuProductFilter: string,
  skuPackFilter: SpicePackSize | 'All'
): EmployeeDashboardSnapshot {
  const account = DEMO_ACCOUNTS.find((a) => a.id === accountId) ?? DEMO_ACCOUNTS[2];
  const assignedDealers = ASSIGNED_DEALERS.filter((d) => d.employeeAccountId === accountId);

  const inRangeEntries = entriesForEmployee.filter((e) =>
    isDateInEmployeeRange(e.date, datePreset, customFrom, customTo)
  );

  const thisMonthEntries = entriesForEmployee.filter((e) =>
    isDateInEmployeeRange(e.date, 'this_month', customFrom, customTo)
  );

  // Use integer paise summation everywhere to prevent floating point drift
  const sumPaiseBy = (
    list: EmployeeTransactionEntry[],
    predicate: (e: EmployeeTransactionEntry) => boolean
  ) => list.filter(predicate).reduce((acc, e) => acc + toPaise(e.amount), 0);

  const approvedSalesPaise = sumPaiseBy(
    inRangeEntries,
    (e) => e.type === 'Sales Invoice' && e.status === 'Approved'
  );
  const pendingBillsPaise = sumPaiseBy(
    inRangeEntries,
    (e) =>
      e.type === 'Sales Invoice' &&
      (e.status === 'Pending Bill Approval' || e.status === 'Pending Discount Approval')
  );
  const approvedCollectionsPaise = sumPaiseBy(
    inRangeEntries,
    (e) => e.type === 'Payment Collection' && e.status === 'Approved'
  );
  const pendingCollectionsPaise = sumPaiseBy(
    inRangeEntries,
    (e) => e.type === 'Payment Collection' && e.status === 'Pending Payment Approval'
  );
  const paymentsSubmittedPaise = approvedCollectionsPaise + pendingCollectionsPaise;
  const salesReturnsPaise = sumPaiseBy(
    inRangeEntries,
    (e) => e.type === 'Sales Return' && e.status === 'Approved'
  );

  const todaysSalesPaise = sumPaiseBy(
    entriesForEmployee,
    (e) => e.date === TODAY_ISO && e.type === 'Sales Invoice' && e.status === 'Approved'
  );
  const thisMonthApprovedSalesPaise = sumPaiseBy(
    thisMonthEntries,
    (e) => e.type === 'Sales Invoice' && e.status === 'Approved'
  );

  // Official outstanding strictly follows: Opening + Approved Sales - Approved Collections - Approved Returns.
  const openingTotalPaise = assignedDealers.reduce(
    (acc, d) => acc + toPaise(d.openingBalance),
    0
  );
  const dealerApprovedSalesTotalPaise = sumPaiseBy(
    thisMonthEntries,
    (e) => e.type === 'Sales Invoice' && e.status === 'Approved'
  );
  const dealerApprovedCollectionsTotalPaise = sumPaiseBy(
    thisMonthEntries,
    (e) => e.type === 'Payment Collection' && e.status === 'Approved'
  );
  const dealerApprovedReturnsTotalPaise = sumPaiseBy(
    thisMonthEntries,
    (e) => e.type === 'Sales Return' && e.status === 'Approved'
  );
  const officialOutstandingPaise =
    datePreset === 'last_month'
      ? Math.max(0, openingTotalPaise)
      : Math.max(
          0,
          openingTotalPaise +
            dealerApprovedSalesTotalPaise -
            dealerApprovedCollectionsTotalPaise -
            dealerApprovedReturnsTotalPaise
        );

  const dealers: DealerWithBalances[] = assignedDealers.map((d) => {
    const dSalesP = sumPaiseBy(
      thisMonthEntries,
      (e) =>
        (e.dealerId === d.id || e.dealerName === d.name) &&
        e.type === 'Sales Invoice' &&
        e.status === 'Approved'
    );
    const dPendingBillsP = sumPaiseBy(
      thisMonthEntries,
      (e) =>
        (e.dealerId === d.id || e.dealerName === d.name) &&
        e.type === 'Sales Invoice' &&
        (e.status === 'Pending Bill Approval' || e.status === 'Pending Discount Approval')
    );
    const dCollectionsP = sumPaiseBy(
      thisMonthEntries,
      (e) =>
        (e.dealerId === d.id || e.dealerName === d.name) &&
        e.type === 'Payment Collection' &&
        e.status === 'Approved'
    );
    const dPendingCollectionsP = sumPaiseBy(
      thisMonthEntries,
      (e) =>
        (e.dealerId === d.id || e.dealerName === d.name) &&
        e.type === 'Payment Collection' &&
        e.status === 'Pending Payment Approval'
    );
    const dReturnsP = sumPaiseBy(
      thisMonthEntries,
      (e) =>
        (e.dealerId === d.id || e.dealerName === d.name) &&
        e.type === 'Sales Return' &&
        e.status === 'Approved'
    );
    return {
      ...d,
      approvedSales: fromPaise(dSalesP),
      pendingBills: fromPaise(dPendingBillsP),
      approvedCollections: fromPaise(dCollectionsP),
      pendingCollections: fromPaise(dPendingCollectionsP),
      approvedReturns: fromPaise(dReturnsP),
      officialOutstanding: fromPaise(
        Math.max(0, toPaise(d.openingBalance) + dSalesP - dCollectionsP - dReturnsP)
      ),
    };
  });

  // Target & Performance (Dec 2026 demo calendar: 27 working days, 21 elapsed, 6 remaining)
  const monthlyTarget = account.monthlyTarget ?? 50000;
  const monthlyTargetPaise = toPaise(monthlyTarget);
  const rawPct =
    monthlyTargetPaise > 0
      ? (thisMonthApprovedSalesPaise / monthlyTargetPaise) * 100
      : 0;
  const achievementPct = Math.round(rawPct * 10) / 10;
  const remainingTargetPaise = Math.max(0, monthlyTargetPaise - thisMonthApprovedSalesPaise);
  const exceededAmountPaise = Math.max(0, thisMonthApprovedSalesPaise - monthlyTargetPaise);
  const totalWorkingDays = 27;
  const elapsedWorkingDays = 21;
  const remainingWorkingDays = 6;
  const requiredDailySales =
    remainingWorkingDays > 0
      ? Math.round(fromPaise(remainingTargetPaise) / remainingWorkingDays)
      : 0;

  const historyBase = EMPLOYEE_MONTHLY_HISTORY[accountId] ?? EMPLOYEE_MONTHLY_HISTORY['acc-emp-a'];
  const monthlyHistory = historyBase.map((pt, idx) =>
    idx === historyBase.length - 1
      ? {
          ...pt,
          approvedSales: fromPaise(thisMonthApprovedSalesPaise),
          approvedCollections: fromPaise(dealerApprovedCollectionsTotalPaise),
        }
      : pt
  );
  const prevMonthPoint = historyBase[historyBase.length - 2];
  const prevPct =
    prevMonthPoint && prevMonthPoint.target > 0
      ? Math.round((prevMonthPoint.approvedSales / prevMonthPoint.target) * 1000) / 10
      : 0;

  // Trend chart points aggregated from employee's in-range approved sales & collections
  const dateBuckets = new Map<string, { period: string; salesPaise: number; collectionsPaise: number }>();
  const sortedDates = [...inRangeEntries]
    .filter((e) => e.status === 'Approved')
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const entry of sortedDates) {
    const [, mm, dd] = entry.date.split('-');
    const label = `${dd}/${mm}`;
    const existing = dateBuckets.get(entry.date) ?? {
      period: label,
      salesPaise: 0,
      collectionsPaise: 0,
    };
    if (entry.type === 'Sales Invoice') existing.salesPaise += toPaise(entry.amount);
    if (entry.type === 'Payment Collection') existing.collectionsPaise += toPaise(entry.amount);
    dateBuckets.set(entry.date, existing);
  }
  const salesTrend = Array.from(dateBuckets.values()).map((b) => ({
    period: b.period,
    sales: fromPaise(b.salesPaise),
    collections: fromPaise(b.collectionsPaise),
  }));

  const empSkuInRange = EMPLOYEE_SKU_SALES.filter(
    (s) =>
      s.employeeAccountId === accountId &&
      isDateInEmployeeRange(s.date, datePreset, customFrom, customTo)
  );

  const productMap = new Map<
    string,
    { product: string; netSalesPaise: number; packets: number; weightKg: number }
  >();
  for (const row of empSkuInRange) {
    const current = productMap.get(row.product) ?? {
      product: row.product,
      netSalesPaise: 0,
      packets: 0,
      weightKg: 0,
    };
    current.netSalesPaise += toPaise(row.netSales);
    current.packets += row.packetsSold;
    current.weightKg += row.weightKg;
    productMap.set(row.product, current);
  }
  const productWiseSales = Array.from(productMap.values())
    .map((p) => ({
      product: p.product,
      netSales: fromPaise(p.netSalesPaise),
      packets: p.packets,
      weightKg: p.weightKg,
    }))
    .sort((a, b) => b.netSales - a.netSales);

  const skuSales = empSkuInRange.filter((row) => {
    if (skuProductFilter !== 'All Products' && row.product !== skuProductFilter) return false;
    if (skuPackFilter !== 'All' && row.packSize !== skuPackFilter) return false;
    return true;
  });

  return {
    accountId,
    targetSummary: {
      monthlyTarget,
      approvedSales: fromPaise(thisMonthApprovedSalesPaise),
      achievementPct,
      remainingTarget: fromPaise(remainingTargetPaise),
      exceededAmount: fromPaise(exceededAmountPaise),
      totalWorkingDays,
      elapsedWorkingDays,
      remainingWorkingDays,
      requiredDailySales,
      previousMonthLabel: prevMonthPoint?.month ?? 'Nov 26',
      previousMonthTarget: prevMonthPoint?.target ?? 45000,
      previousMonthAchieved: prevMonthPoint?.approvedSales ?? 41200,
      previousMonthPct: prevPct,
    },
    kpis: {
      approvedSales: fromPaise(approvedSalesPaise),
      pendingBills: fromPaise(pendingBillsPaise),
      approvedCollections: fromPaise(approvedCollectionsPaise),
      officialOutstanding: fromPaise(officialOutstandingPaise),
      paymentsSubmitted: fromPaise(paymentsSubmittedPaise),
      pendingCollections: fromPaise(pendingCollectionsPaise),
      totalDealers: assignedDealers.length,
      salesReturns: fromPaise(salesReturnsPaise),
      todaysSales: fromPaise(todaysSalesPaise),
      thisMonthSales: fromPaise(thisMonthApprovedSalesPaise),
    },
    dealers,
    filteredEntries: [...inRangeEntries].sort((a, b) => b.date.localeCompare(a.date)),
    allEmployeeEntries: [...entriesForEmployee].sort((a, b) => b.date.localeCompare(a.date)),
    salesTrend,
    productWiseSales,
    monthlyHistory,
    skuSales,
  };
}
