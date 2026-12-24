import {
  BomRecord,
  DispatchRecord,
  EmployeeRecord,
  ExpenseRecord,
  LeaveRecord,
  PayrollRecord,
  ProductionOrderRecord,
  PurchaseRecord,
  StockMovementRecord,
  SupplierRecord,
  WarehouseRecord,
} from '@/types/operations';

export const INITIAL_WAREHOUSES: WarehouseRecord[] = [
  { id:'wh-hyd', code:'WH-HYD-01', name:'Hyderabad Central Depot', address:'Balkampet, Hyderabad, Telangana', manager:'Vikram Reddy', capacity:50000, zones:['Sellable','Quarantine','Damaged'], status:'Active' },
  { id:'wh-war', code:'WH-WAR-01', name:'Warangal Regional Depot', address:'Enumamula, Warangal, Telangana', manager:'Priya K.', capacity:22000, zones:['Sellable','Quarantine'], status:'Active' },
  { id:'wh-plant', code:'WH-PLANT-01', name:'MSR Processing Plant', address:'Jeedimetla, Hyderabad, Telangana', manager:'Kavitha Sharma', capacity:35000, zones:['Raw Material','Packaging','Finished Goods','QC Hold'], status:'Active' },
];

export const INITIAL_STOCK_MOVEMENTS: StockMovementRecord[] = [
  { id:'mov-001', skuId:'sku-prd-chilli-100g', skuCode:'MSR-CHL-100', batchNumber:'B26001', warehouseId:'wh-hyd', warehouseName:'Hyderabad Central Depot', type:'Opening Stock', quantity:480, unit:'Packets', reference:'OPEN-2026-001', timestamp:'2026-12-01 09:00', status:'Posted', notes:'Opening balance import.' },
  { id:'mov-002', skuId:'sku-prd-haldi-100g', skuCode:'MSR-HLD-100', batchNumber:'B26002', warehouseId:'wh-hyd', warehouseName:'Hyderabad Central Depot', type:'Inward', quantity:600, unit:'Packets', reference:'GRN-2026-001', timestamp:'2026-12-18 11:30', status:'Posted', notes:'QC accepted receipt.' },
  { id:'mov-003', skuId:'sku-prd-chilli-100g', skuCode:'MSR-CHL-100', batchNumber:'B26001', warehouseId:'wh-hyd', warehouseName:'Hyderabad Central Depot', type:'Outward', quantity:20, unit:'Packets', reference:'INV-2026-001', timestamp:'2026-12-20 15:10', status:'Posted', notes:'Approved invoice fulfilment.' },
  { id:'mov-004', skuId:'sku-prd-chilli-100g', skuCode:'MSR-CHL-100', batchNumber:'B26001', warehouseId:'wh-hyd', warehouseName:'Hyderabad Central Depot', type:'Damaged', quantity:5, unit:'Packets', reference:'QC-DMG-001', timestamp:'2026-12-22 14:20', status:'Posted', notes:'Moved to damaged stock.' },
  { id:'mov-005', skuId:'sku-prd-coriander-100g', skuCode:'MSR-COR-100', batchNumber:'B26005', warehouseId:'wh-war', warehouseName:'Warangal Regional Depot', type:'Transfer', quantity:250, unit:'Packets', reference:'TRF-2026-001', timestamp:'2026-12-23 10:15', status:'Posted', notes:'Received at destination.' },
];

export const INITIAL_SUPPLIERS: SupplierRecord[] = [
  { id:'sup-1', code:'SUP-001', name:'Telangana Spice Aggregators', contactPerson:'Suresh Rao', phone:'+91 98490 31001', email:'purchase@tsagri.example', gstin:'36DEMOA1201A1Z1', pan:'DEMOA1201A', category:'Raw Material', materials:['Dry Red Chilli','Turmeric','Coriander Seeds'], paymentTerms:'Net 30', openingBalancePaise:0, status:'Active' },
  { id:'sup-2', code:'SUP-002', name:'GreenPack Films Pvt Ltd', contactPerson:'Anita Menon', phone:'+91 98490 31002', email:'accounts@greenpack.example', gstin:'36DEMOB1202B1Z2', pan:'DEMOB1202B', category:'Packaging', materials:['Printed Pouches','Corrugated Cartons'], paymentTerms:'Net 15', openingBalancePaise:250000, status:'Active' },
];

export const INITIAL_PURCHASES: PurchaseRecord[] = [
  { id:'pur-1', number:'PO-2026-001', supplierId:'sup-1', supplierName:'Telangana Spice Aggregators', kind:'Purchase Order', date:'2026-12-20', amountPaise:1250000, status:'Approved', reference:'REQ-001' },
  { id:'pur-2', number:'GRN-2026-001', supplierId:'sup-1', supplierName:'Telangana Spice Aggregators', kind:'Goods Receipt', date:'2026-12-22', amountPaise:1250000, status:'Partial Receipt', reference:'PO-2026-001' },
  { id:'pur-3', number:'PINV-2026-001', supplierId:'sup-2', supplierName:'GreenPack Films Pvt Ltd', kind:'Purchase Invoice', date:'2026-12-23', amountPaise:410000, status:'Pending Approval', reference:'GRN-2026-002' },
];

export const INITIAL_BOMS: BomRecord[] = [
  { id:'bom-chilli-1', recipeName:'Chilli Powder Standard Blend', version:'V1.0', finishedSkuCode:'MSR-CHL-100', expectedOutputKg:95, processingLossPct:5, status:'Approved', effectiveDate:'2026-12-01', rawMaterialCostPaise:125000, labourCostPaise:18000, processingCostPaise:22000 },
  { id:'bom-haldi-1', recipeName:'Haldi Powder Standard Blend', version:'V1.0', finishedSkuCode:'MSR-HLD-100', expectedOutputKg:96, processingLossPct:4, status:'Approved', effectiveDate:'2026-12-01', rawMaterialCostPaise:118000, labourCostPaise:18000, processingCostPaise:20000 },
];

export const INITIAL_PRODUCTION_ORDERS: ProductionOrderRecord[] = [
  { id:'prod-1', number:'MO-2026-001', bomId:'bom-chilli-1', type:'In-house', finishedSkuCode:'MSR-CHL-100', plannedKg:100, actualOutputKg:95, wastageKg:5, status:'QC Pending', batchNumber:'BATCH-CHL-2601', date:'2026-12-23' },
  { id:'prod-2', number:'MO-2026-002', bomId:'bom-haldi-1', type:'Third-party', finishedSkuCode:'MSR-HLD-100', plannedKg:50, actualOutputKg:48, wastageKg:2, status:'Completed', batchNumber:'BATCH-HLD-2602', date:'2026-12-22' },
];

export const INITIAL_DISPATCHES: DispatchRecord[] = [
  { id:'disp-1', number:'DC-2026-001', invoiceNumber:'MSR-INV-2026-001', dealerName:'Agarwal Distributors', status:'In Transit', packages:12, dispatchDate:'2026-12-24', vehicle:'TS09-DEM-1201', lrNumber:'LR-DEMO-001' },
  { id:'disp-2', number:'DC-2026-002', invoiceNumber:'MSR-INV-2026-002', dealerName:'Kakatiya Spice Mart', status:'Packed', packages:8, dispatchDate:'2026-12-24', vehicle:'TS05-DEM-2202', lrNumber:'LR-DEMO-002' },
];

export const INITIAL_EXPENSES: ExpenseRecord[] = [
  { id:'exp-1', number:'EXP-2026-001', date:'2026-12-24', category:'Transport', department:'Dispatch', employeeName:'Vikram Reddy', amountPaise:850000, status:'Approved', paymentStatus:'Paid', description:'Regional depot delivery transport.' },
  { id:'exp-2', number:'EXP-2026-002', date:'2026-12-24', category:'Manufacturing expenses', department:'Plant', employeeName:'Kavitha Sharma', amountPaise:125000, status:'Pending Approval', paymentStatus:'Unpaid', description:'Processing consumables.' },
];

export const INITIAL_EMPLOYEES: EmployeeRecord[] = [
  { id:'emp-1', employeeId:'MSR-EMP-104', name:'Ramesh Kumar', department:'Sales', designation:'Territory Sales Executive', email:'ramesh.k@msraroma.in', phone:'+91 98662 44104', joiningDate:'2023-03-15', reportingManager:'Ananya Nair', territory:'Hyderabad West', employmentType:'Permanent', status:'Active', monthlySalaryPaise:3200000 },
  { id:'emp-2', employeeId:'MSR-EMP-108', name:'Priya K.', department:'Sales', designation:'Territory Sales Executive', email:'priya.k@msraroma.in', phone:'+91 97014 88108', joiningDate:'2024-01-08', reportingManager:'Ananya Nair', territory:'Warangal & Karimnagar', employmentType:'Permanent', status:'Active', monthlySalaryPaise:3000000 },
  { id:'emp-3', employeeId:'MSR-EMP-112', name:'Vikram Reddy', department:'Operations', designation:'Warehouse Manager', email:'vikram.r@msraroma.in', phone:'+91 98490 44112', joiningDate:'2022-08-01', reportingManager:'Arjun Singh', territory:'All Telangana Depots', employmentType:'Permanent', status:'Active', monthlySalaryPaise:4500000 },
];

export const INITIAL_LEAVES: LeaveRecord[] = [
  { id:'leave-1', employeeId:'MSR-EMP-104', employeeName:'Ramesh Kumar', leaveType:'Casual', startDate:'2026-12-29', endDate:'2026-12-30', status:'Pending', reason:'Family event.' },
  { id:'leave-2', employeeId:'MSR-EMP-108', employeeName:'Priya K.', leaveType:'Sick', startDate:'2026-12-24', endDate:'2026-12-24', status:'Approved', reason:'Medical consultation.' },
];

export const INITIAL_PAYROLL: PayrollRecord[] = [
  { id:'payroll-1', employeeId:'MSR-EMP-104', employeeName:'Ramesh Kumar', month:'December 2026', basicPaise:2400000, allowancesPaise:650000, incentivesPaise:180000, deductionsPaise:250000, netPaise:2980000, status:'Pending Approval', paymentStatus:'Unpaid' },
  { id:'payroll-2', employeeId:'MSR-EMP-108', employeeName:'Priya K.', month:'December 2026', basicPaise:2200000, allowancesPaise:600000, incentivesPaise:220000, deductionsPaise:230000, netPaise:2790000, status:'Approved', paymentStatus:'Paid' },
];
