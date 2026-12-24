export type ApprovalStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected';
export type MovementType = 'Opening Stock' | 'Inward' | 'Outward' | 'Reservation' | 'Release' | 'Adjustment' | 'Transfer' | 'Damaged' | 'Write-off';

export interface WarehouseRecord {
  id: string;
  code: string;
  name: string;
  address: string;
  manager: string;
  capacity: number;
  zones: string[];
  status: 'Active' | 'Inactive';
}

export interface StockMovementRecord {
  id: string;
  skuId: string;
  skuCode: string;
  batchNumber: string;
  warehouseId: string;
  warehouseName: string;
  type: MovementType;
  quantity: number;
  unit: string;
  reference: string;
  timestamp: string;
  status: 'Posted' | 'Pending Approval' | 'Rejected';
  notes: string;
}

export interface SupplierRecord {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  pan: string;
  category: string;
  materials: string[];
  paymentTerms: string;
  openingBalancePaise: number;
  status: 'Active' | 'Inactive';
}

export interface PurchaseRecord {
  id: string;
  number: string;
  supplierId: string;
  supplierName: string;
  kind: 'Requisition' | 'Quotation' | 'Purchase Order' | 'Goods Receipt' | 'Purchase Invoice' | 'Purchase Return';
  date: string;
  amountPaise: number;
  status: ApprovalStatus | 'Partial Receipt';
  reference: string;
}

export interface BomRecord {
  id: string;
  recipeName: string;
  version: string;
  finishedSkuCode: string;
  expectedOutputKg: number;
  processingLossPct: number;
  status: 'Draft' | 'Pending Approval' | 'Approved';
  effectiveDate: string;
  rawMaterialCostPaise: number;
  labourCostPaise: number;
  processingCostPaise: number;
}

export interface ProductionOrderRecord {
  id: string;
  number: string;
  bomId: string;
  type: 'In-house' | 'Third-party';
  finishedSkuCode: string;
  plannedKg: number;
  actualOutputKg: number;
  wastageKg: number;
  status: 'Draft' | 'Material Reserved' | 'In Process' | 'QC Pending' | 'Completed' | 'Quarantined';
  batchNumber: string;
  date: string;
}

export interface DispatchRecord {
  id: string;
  number: string;
  invoiceNumber: string;
  dealerName: string;
  status: 'Ready to Pick' | 'Picking' | 'Packed' | 'Dispatched' | 'In Transit' | 'Partially Delivered' | 'Delivered' | 'Failed' | 'Returned';
  packages: number;
  dispatchDate: string;
  vehicle: string;
  lrNumber: string;
}

export interface ExpenseRecord {
  id: string;
  number: string;
  date: string;
  category: 'Salary' | 'Rent' | 'Transport' | 'Courier' | 'Packing' | 'Marketing' | 'Advertising' | 'Fuel' | 'Travel' | 'Electricity' | 'Maintenance' | 'Manufacturing expenses' | 'Miscellaneous';
  department: string;
  employeeName: string;
  amountPaise: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected';
  paymentStatus: 'Unpaid' | 'Paid';
  description: string;
}

export interface EmployeeRecord {
  id: string;
  employeeId: string;
  name: string;
  department: string;
  designation: string;
  email: string;
  phone: string;
  joiningDate: string;
  reportingManager: string;
  territory: string;
  employmentType: 'Permanent' | 'Contract';
  status: 'Active' | 'Inactive';
  monthlySalaryPaise: number;
}

export interface LeaveRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: 'Casual' | 'Sick' | 'Earned';
  startDate: string;
  endDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string;
  basicPaise: number;
  allowancesPaise: number;
  incentivesPaise: number;
  deductionsPaise: number;
  netPaise: number;
  status: 'Draft' | 'Pending Approval' | 'Approved';
  paymentStatus: 'Unpaid' | 'Paid';
}
