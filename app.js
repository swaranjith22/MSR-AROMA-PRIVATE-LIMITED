const icons = {
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  network: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="2.5" width="6" height="5" rx="1"/><rect x="2.5" y="16.5" width="6" height="5" rx="1"/><rect x="15.5" y="16.5" width="6" height="5" rx="1"/><path d="M12 7.5v4m-6.5 5v-3h13v3M12 11.5H5.5m6.5 0h6.5"/></svg>',
  boxes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9M8 5.2l8 4.5"/></svg>',
  factory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21V10l6 3V9l6 3V3h4v18H3Z"/><path d="M7 17h2m3 0h2m2 0h1M17 7h2"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H19v16H5.5A2.5 2.5 0 0 1 3 17.5v-11Z"/><path d="M3 7h16M15 14h4"/><circle cx="15" cy="14" r=".5" fill="currentColor"/></svg>',
  landmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m3 9 9-5 9 5M4 10h16M5 20h14M7 10v10m5-10v10m5-10v10M3 20h18"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5.5a3 3 0 0 1 0 5.8M18 21v-2a6 6 0 0 0-2.3-4.7"/></svg>',
  warehouse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m3 9 9-5 9 5v12H3V9Z"/><path d="M3 9h18M8 21v-7h8v7M7 11h.01M12 11h.01M17 11h.01"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2h8l4 4v16H6V2Z"/><path d="M14 2v5h5M9 12h6M9 16h6"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2ZM19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7L19 17Z"/></svg>',
  'chevron-right': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>',
  'chevron-down': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 9a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 20h16"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
  'trending-up': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 17 6-6 4 4 7-8M14 7h6v6"/></svg>',
  'arrow-up-right': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M9 7h8v8"/></svg>',
  'arrow-right': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 5h18M6 12h12m-9 7h6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 4 4L19 6"/></svg>'
};

const views = {
  sales: { title: 'Sales & Billing', eyebrow: 'ORDER TO CASH', desc: 'Manage orders, invoices, credit notes and customer-facing schemes.', action: 'Create invoice', kpis: [['₹ 38.46L', 'Net sales · Dec', '+18.4%'], ['284', 'Invoices issued', '+12 today'], ['₹ 1.26L', 'Credit notes', '4 pending'], ['₹ 19.24L', 'Customer outstanding', '82 accounts']], headers: ['INVOICE', 'CUSTOMER / CHANNEL', 'INVOICE VALUE', 'PAYMENT STATUS'], rows: [['INV-2651', 'Prakash Enterprises · Distributor', '₹ 84,260', 'Paid'], ['INV-2650', 'Agarwal Distributors · Distributor', '₹ 62,940', 'Due 14 Jan'], ['INV-2649', 'Shree Mahavir Stores · Retailer', '₹ 28,300', 'Paid'], ['INV-2648', 'Kohinoor Super Stockist · Super Stockist', '₹ 48,720', 'Approval required']] },
  distribution: { title: 'Distribution Network', eyebrow: 'CHANNEL MANAGEMENT', desc: 'One connected view from super stockist to retailer.', action: 'Add partner', kpis: [['8', 'Super stockists', 'All active'], ['36', 'Distributors', '+3 this quarter'], ['1,248', 'Retail outlets', '+58 this month'], ['₹ 19.24L', 'Network outstanding', '₹ 4.2L overdue']], headers: ['PARTNER', 'TERRITORY', 'MONTHLY SALES', 'OUTSTANDING'], rows: [['Kohinoor Super Stockist', 'Telangana · North', '₹ 4,82,640', '₹ 1,18,240'], ['Agarwal Distributors', 'Hyderabad · West', '₹ 3,24,580', '₹ 82,560'], ['Prakash Enterprises', 'Warangal', '₹ 2,96,220', '₹ 61,940'], ['Shree Mahavir Stores', 'Nizamabad', '₹ 1,84,360', '₹ 27,800']] },
  inventory: { title: 'Inventory Control', eyebrow: 'STOCK & BATCHES', desc: 'Track raw material, finished goods and packaging across every warehouse.', action: 'Add stock entry', kpis: [['₹ 27.86L', 'Total stock value', '4 warehouses'], ['124', 'Active batches', '18 expiring in 90 days'], ['3', 'Low-stock SKUs', 'Reorder now'], ['₹ 1.14L', 'Damaged / returns', 'This month']], headers: ['PRODUCT / BATCH', 'WAREHOUSE', 'ON HAND', 'STOCK HEALTH'], rows: [['Garam Masala 100g · GM-2412', 'Hyderabad Central', '2,480 units', 'Healthy'], ['Chilli Powder 500g · CP-2411', 'Hyderabad Central', '860 units', 'Low stock'], ['Turmeric Powder 200g · TP-2409', 'Warangal Depot', '1,280 units', 'Healthy'], ['Printed Pouches · PK-092', 'Packaging Store', '4,600 units', 'Reorder']] },
  production: { title: 'Production', eyebrow: 'MANUFACTURING', desc: 'Plan BOMs, production batches, output, wastage and quality checks.', action: 'Create batch', kpis: [['12', 'Open batches', '3 ready for QC'], ['4.8T', 'Output this month', '+9.2%'], ['1.8%', 'Process wastage', 'Within target'], ['₹ 81.60', 'Avg. cost / kg', '-₹2.4 vs Nov']], headers: ['BATCH', 'FORMULATION', 'PLANNED OUTPUT', 'STAGE'], rows: [['PB-224', 'Garam Masala · 100g', '480 kg', 'Completed'], ['PB-225', 'Chilli Powder · 500g', '1,200 kg', 'Quality check'], ['PB-226', 'Chicken Masala · 50g', '360 kg', 'In production'], ['PB-227', 'Turmeric Powder · 200g', '750 kg', 'Scheduled']] },
  collections: { title: 'Collections', eyebrow: 'RECEIVABLES', desc: 'Capture cash, UPI, bank and cheque collections with approval controls.', action: 'Record collection', kpis: [['₹ 12.64L', 'Collected this month', '84% of target'], ['₹ 19.24L', 'Total outstanding', '82 accounts'], ['₹ 4.20L', 'Overdue receivable', '22 accounts'], ['₹ 92,640', 'Awaiting approval', '7 collections']], headers: ['COLLECTION', 'CUSTOMER', 'MODE / REFERENCE', 'APPROVAL'], rows: [['CL-811', 'Prakash Enterprises', 'Bank transfer · UTR920439', 'Approved'], ['CL-810', 'Srinivas Agencies', 'UPI · MSR895130', 'Approved'], ['CL-809', 'Kohinoor Super Stockist', 'Cheque · 005831', 'Awaiting approval'], ['CL-808', 'Shree Mahavir Stores', 'Cash · Proof attached', 'Approved']] },
  accounts: { title: 'Accounts & GST', eyebrow: 'FINANCIAL COMMAND CENTRE', desc: 'Keep books reconciled, protect approvals and stay filing-ready.', action: 'Create journal', kpis: [['₹ 8.72L', 'GST payable · Dec', 'GSTR-3B due 20 Jan'], ['₹ 5.18L', 'Input tax credit', '82% reconciled'], ['₹ 10.86L', 'Net operating profit', '28.2% margin'], ['4', 'GST exceptions', 'Need resolution']], headers: ['LEDGER / RETURN', 'PERIOD', 'AMOUNT', 'STATUS'], rows: [['GSTR-3B · December 2026', '01–31 Dec', '₹ 8,72,420', 'In review'], ['Output GST Register', 'December 2026', '₹ 11,28,560', 'Reconciled'], ['Input Tax Credit', 'December 2026', '₹ 5,18,240', '4 exceptions'], ['Cash & Bank Book', 'Today', '₹ 18,62,840', 'Up to date']] },
  purchases: { title: 'Purchases & Suppliers', eyebrow: 'PROCURE TO PAY', desc: 'Manage suppliers, POs, inbound stock and payment approvals.', action: 'New purchase order', kpis: [['₹ 14.80L', 'Purchase value · Dec', '+6.2%'], ['18', 'Open purchase orders', '₹ 6.4L committed'], ['₹ 9.84L', 'Supplier payable', '12 suppliers'], ['3', 'GRNs awaiting invoice', 'Action needed']], headers: ['PO / INVOICE', 'SUPPLIER', 'VALUE', 'STATUS'], rows: [['PO-481', 'Deccan Spices & Foods', '₹ 2,86,400', 'Part received'], ['PI-804', 'Vijaya Packaging', '₹ 1,42,800', 'Payment due'], ['PO-480', 'Sree Lakshmi Traders', '₹ 84,960', 'Approved'], ['GRN-249', 'Nagarjuna Logistics', '₹ 22,400', 'Invoice pending']] },
  expenses: { title: 'Expenses', eyebrow: 'COST CONTROL', desc: 'Review operating costs, proofs and approval routes in one place.', action: 'Add expense', kpis: [['₹ 5.62L', 'Expenses · Dec', '+3.1%'], ['₹ 1.48L', 'Transport & freight', '26.3% of spend'], ['₹ 84,240', 'Pending approval', '11 claims'], ['₹ 2.16L', 'Payroll provision', 'December']], headers: ['EXPENSE', 'CATEGORY', 'AMOUNT', 'STATUS'], rows: [['EXP-452', 'Transport · Nagarjuna Logistics', '₹ 5,640', 'Awaiting approval'], ['EXP-451', 'Marketing · Store display', '₹ 24,800', 'Approved'], ['EXP-450', 'Fuel · Field sales team', '₹ 8,420', 'Paid'], ['EXP-449', 'Courier · Blue Dart', '₹ 3,280', 'Approved']] },
  team: { title: 'People & Targets', eyebrow: 'TEAM PERFORMANCE', desc: 'Give every employee the right customers, targets and secure access.', action: 'Add employee', kpis: [['48', 'Active employees', '7 roles assigned'], ['84%', 'Monthly target achieved', 'Sales team'], ['96.2%', 'Attendance rate', 'December'], ['₹ 1.24L', 'Incentives accrued', 'This month']], headers: ['EMPLOYEE', 'ROLE / TERRITORY', 'MONTHLY SALES', 'TARGET STATUS'], rows: [['Ramesh Kumar', 'Sales Executive · Hyderabad West', '₹ 8,42,600', '112% achieved'], ['Priya K.', 'Sales Executive · Warangal', '₹ 6,84,220', '94% achieved'], ['Ananya Nair', 'Area Sales Manager · North', '₹ 11,26,400', '106% achieved'], ['Mukesh P.', 'Collection Executive · Central', '₹ 4,18,900', '89% achieved']] },
  warehouse: { title: 'Warehouses & Dispatch', eyebrow: 'FULFILMENT', desc: 'Orchestrate stock transfers, picks, delivery challans and proof of delivery.', action: 'Create transfer', kpis: [['4', 'Active warehouses', 'All operational'], ['22', 'Dispatches today', '18 delivered'], ['6', 'Open transfers', '2 in transit'], ['3', 'PODs pending', 'Follow up today']], headers: ['DISPATCH / TRANSFER', 'ROUTE', 'VALUE / UNITS', 'STATUS'], rows: [['DC-1284', 'Hyderabad → Warangal', '₹ 1,24,600 · 840 units', 'In transit'], ['DC-1283', 'Hyderabad → Nizamabad', '₹ 86,220 · 580 units', 'Delivered'], ['ST-091', 'Central → Warangal Depot', '1,200 units', 'Picking'], ['DC-1282', 'Hyderabad local route', '₹ 48,930 · 320 units', 'POD pending']] },
  reports: { title: 'Reports', eyebrow: 'DECISION SUPPORT', desc: 'Download board-ready reports across every business function.', action: 'Schedule report', kpis: [['28', 'Saved reports', 'Across 10 modules'], ['9', 'Scheduled deliveries', 'Email & mobile'], ['14', 'Custom views', 'Role-based'], ['100%', 'Audit coverage', 'Financial transactions']], headers: ['REPORT', 'FREQUENCY', 'LAST GENERATED', 'FORMAT'], rows: [['Daily Sales & Collections', 'Daily · 8:30 PM', 'Today, 8:30 PM', 'PDF + Excel'], ['GST Sales Register', 'Monthly', '20 Dec 2026', 'Excel'], ['Inventory Ageing', 'Weekly', '19 Dec 2026', 'PDF'], ['Profit & Loss', 'Monthly', '30 Nov 2026', 'PDF + Excel']] }
};

const dashboardMarkup = document.querySelector('#page').innerHTML;
const page = document.querySelector('#page');
const modal = document.querySelector('#modal');
const modalContent = document.querySelector('#modalContent');
const toast = document.querySelector('#toast');
let currentView = 'dashboard';

function injectIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(node => {
    const icon = icons[node.dataset.icon];
    if (icon) node.innerHTML = icon;
  });
}

function moneyTag(value) {
  const lower = value.toLowerCase();
  const cls = lower.includes('awaiting') || lower.includes('due') || lower.includes('pending') || lower.includes('review') || lower.includes('exception') || lower.includes('low') || lower.includes('reorder') || lower.includes('transit') || lower.includes('picking') ? 'tag-amber' : 'tag-green';
  return `<span class="tag ${cls}">${value}</span>`;
}

function renderModule(key) {
  const data = views[key];
  if (!data) return;
  currentView = key;
  document.title = `MSR AROMA | ${data.title}`;
  page.innerHTML = `
    <section class="page-intro module-intro">
      <div><p class="eyebrow">${data.eyebrow}</p><h1>${data.title}</h1><p class="subhead">${data.desc}</p></div>
      <div class="intro-actions"><button class="button button-ghost module-export"><i data-icon="download"></i> Export</button><button class="button button-dark module-create"><i data-icon="plus"></i> ${data.action}</button></div>
    </section>
    <section class="module-kpis">${data.kpis.map((k, index) => `<article class="module-kpi"><div><span>${k[1]}</span><strong>${k[0]}</strong></div><small class="${index === 2 ? 'neutral' : ''}">${k[2]}</small></article>`).join('')}</section>
    <section class="module-main-grid">
      <article class="panel table-panel module-table"><div class="panel-head"><div><p class="card-kicker">LIVE REGISTER</p><h2>Latest activity</h2></div><button class="select-mini">December 2026 <i data-icon="chevron-down"></i></button></div><div class="table-scroll"><table><thead><tr>${data.headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${data.rows.map(row => `<tr>${row.map((cell, i) => `<td>${i === 0 || i === 2 ? `<strong>${cell}</strong>` : i === 3 ? moneyTag(cell) : cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div></article>
      <aside class="module-insight"><p class="card-kicker">CONTROL ROOM</p><h2>At a glance</h2><div class="insight-line"><i data-icon="check"></i><p><strong>Permission-aware</strong><br><span>Data is scoped to the signed-in role.</span></p></div><div class="insight-line"><i data-icon="file"></i><p><strong>Full audit trail</strong><br><span>Every approval and change is traceable.</span></p></div><div class="insight-line"><i data-icon="bell"></i><p><strong>Smart alerts active</strong><br><span>Get notified before a deadline slips.</span></p></div><button class="button button-dark insight-button">Open workspace <i data-icon="arrow-right"></i></button></aside>
    </section>
    <section class="module-bottom"><article class="panel"><div class="panel-head"><div><p class="card-kicker">QUICK ACTIONS</p><h2>Keep work moving</h2></div></div><div class="quick-actions"><button><i data-icon="plus"></i><span>New record</span></button><button><i data-icon="file"></i><span>View register</span></button><button><i data-icon="download"></i><span>Export Excel</span></button><button><i data-icon="users"></i><span>Share with team</span></button></div></article><article class="panel module-note"><p class="card-kicker">COMPLIANCE STATUS</p><h2>Books are protected</h2><p>Approved financial and stock records are locked. Any amendments create a governed revision trail.</p><span class="tag tag-green">Audit trail active</span></article></section>`;
  setCrumbs(data.title);
  markNavigation(key);
  injectIcons(page);
  bindDynamicActions();
}

function renderDashboard() {
  currentView = 'dashboard';
  document.title = 'MSR AROMA | Command Centre';
  page.innerHTML = dashboardMarkup;
  setCrumbs('Overview');
  markNavigation('dashboard');
  injectIcons(page);
  bindDynamicActions();
}

function setCrumbs(title) {
  document.querySelector('#crumbs').innerHTML = `<span>MSR Aroma</span><i data-icon="chevron-right"></i><strong>${title}</strong>`;
  injectIcons(document.querySelector('#crumbs'));
}

function markNavigation(key) {
  document.querySelectorAll('.nav-item').forEach(link => link.classList.toggle('active', link.dataset.view === key));
}

function openModal(title, description, options) {
  modalContent.innerHTML = `<h2>${title}</h2><p>${description}</p><div class="modal-options">${options.map(option => `<button class="modal-option" data-toast="${option.toast || option.title}">${option.title}<small>${option.description}</small></button>`).join('')}</div>`;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  modal.querySelectorAll('[data-toast]').forEach(button => button.addEventListener('click', () => { closeModal(); showToast(`${button.dataset.toast} opened`); }));
}

function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
function showToast(message) { document.querySelector('#toastText').textContent = message; toast.classList.add('show'); clearTimeout(window.toastTimeout); window.toastTimeout = setTimeout(() => toast.classList.remove('show'), 2800); }

function bindDynamicActions() {
  page.querySelectorAll('[data-view]').forEach(link => link.addEventListener('click', handleNavigation));
  page.querySelector('#quickAdd')?.addEventListener('click', showQuickCreate);
  page.querySelector('#exportButton')?.addEventListener('click', () => showToast('December performance report is ready to export'));
  page.querySelector('#gstButton')?.addEventListener('click', () => renderModule('accounts'));
  page.querySelector('#activityButton')?.addEventListener('click', () => showToast('Activity log opened'));
  page.querySelector('#approvalFilter')?.addEventListener('click', () => showToast('Approvals filtered to your workspace'));
  page.querySelectorAll('.approve-small').forEach(button => button.addEventListener('click', () => showToast('Approval review opened')));
  page.querySelector('.module-create')?.addEventListener('click', () => showToast('New workflow opened'));
  page.querySelector('.module-export')?.addEventListener('click', () => showToast('Excel export is being prepared'));
  page.querySelector('.insight-button')?.addEventListener('click', () => showToast('Workspace opened'));
  page.querySelectorAll('.quick-actions button').forEach(button => button.addEventListener('click', () => showToast(`${button.innerText.trim()} started`)));
}

function handleNavigation(event) {
  event.preventDefault();
  const view = event.currentTarget.dataset.view;
  if (view === 'dashboard') renderDashboard();
  else if (view === 'approvals') showApprovals();
  else renderModule(view);
  window.location.hash = view;
  document.querySelector('#sidebar').classList.remove('open');
}

function showApprovals() {
  currentView = 'approvals';
  document.title = 'MSR AROMA | Approvals';
  page.innerHTML = `<section class="page-intro module-intro"><div><p class="eyebrow">GOVERNANCE CENTRE</p><h1>Pending approvals</h1><p class="subhead">Review the transactions that need your decision. Every outcome is permanently recorded.</p></div><div class="intro-actions"><button class="button button-ghost"><i data-icon="filter"></i> Filter queue</button><button class="button button-dark"><i data-icon="file"></i> Approval policy</button></div></section><section class="approval-board"><article class="approval-column"><div class="approval-column-head"><span class="approval-count">4</span><h3>Financial</h3></div>${approvalCard('Sales invoice', 'INV-2648', 'Priya K.', '₹48,720', '12 min ago')}${approvalCard('Customer collection', 'CL-809', 'Mukesh P.', '₹18,500', '38 min ago')}${approvalCard('Expense claim', 'EXP-452', 'Ananya Nair', '₹5,640', '2 hours ago')}${approvalCard('Supplier payment', 'PAY-392', 'Accounts Team', '₹1,42,800', '3 hours ago')}</article><article class="approval-column"><div class="approval-column-head"><span class="approval-count amber">2</span><h3>Commercial</h3></div>${approvalCard('Discount request', 'DISC-117', 'Ramesh Kumar', '12% special price', '18 min ago')}${approvalCard('Credit limit change', 'CL-204', 'Agarwal Distributors', '₹5,00,000', 'Yesterday')}</article><article class="approval-column"><div class="approval-column-head"><span class="approval-count green">2</span><h3>Operations</h3></div>${approvalCard('Stock adjustment', 'SA-91', 'Central warehouse', '24 units', '1 hour ago')}${approvalCard('Sales return', 'SR-68', 'Shree Mahavir Stores', '₹12,400', 'Yesterday')}</article></section>`;
  setCrumbs('Approvals');
  markNavigation('none');
  injectIcons(page);
  page.querySelectorAll('.approval-decision').forEach(button => button.addEventListener('click', () => { button.closest('.approval-card').classList.add('decided'); showToast(`Transaction ${button.dataset.decision}`); }));
}

function approvalCard(type, id, owner, amount, time) {
  return `<article class="approval-card"><span class="approval-card-type">${type}</span><h4>${id}</h4><p><strong>${owner}</strong><span>${amount}</span></p><time>${time}</time><div><button class="approval-decision approve" data-decision="approved">Approve</button><button class="approval-decision reject" data-decision="sent back">Send back</button></div></article>`;
}

function showQuickCreate() {
  openModal('Create new', 'Start a governed transaction. The correct workflow and approvals will be applied automatically.', [
    { title: 'Sales invoice', description: 'Create an invoice from an order or direct sale.' },
    { title: 'Sales order', description: 'Reserve stock and route an order for fulfilment.' },
    { title: 'Payment collection', description: 'Record cash, UPI, bank transfer or cheque.' },
    { title: 'Expense claim', description: 'Upload a bill and send it for approval.' }
  ]);
}

document.querySelectorAll('.nav-item').forEach(link => link.addEventListener('click', handleNavigation));
document.querySelector('#menuButton').addEventListener('click', () => document.querySelector('#sidebar').classList.add('open'));
document.querySelector('#closeMenu').addEventListener('click', () => document.querySelector('#sidebar').classList.remove('open'));
document.querySelector('#overlay').addEventListener('click', () => document.querySelector('#sidebar').classList.remove('open'));
document.querySelector('#modalClose').addEventListener('click', closeModal);
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
document.querySelector('#searchButton').addEventListener('click', () => openModal('Search MSR Aroma', 'Quickly find a customer, invoice, batch, product or report.', [{ title: 'Recent: INV-2651', description: 'Sales invoice · Prakash Enterprises' }, { title: 'Recent: Garam Masala 100g', description: 'Product & SKU catalogue' }, { title: 'Recent: GSTR-3B', description: 'GST filing workspace' }]));
document.querySelector('#notificationButton').addEventListener('click', () => openModal('Notifications', 'You have 5 unread notifications.', [{ title: '4 GST exceptions need review', description: 'GSTR-2B reconciliation · 15 min ago' }, { title: 'Stock below reorder point', description: 'Chilli Powder 500g · 42 min ago' }, { title: 'Collection awaiting approval', description: 'CL-809 · 1 hour ago' }]));
document.querySelector('#periodButton').addEventListener('click', () => showToast('Reporting period selector opened'));
document.querySelector('#helpButton').addEventListener('click', () => openModal('Support centre', 'Find answers, open a support ticket or contact your implementation team.', [{ title: 'Open help guide', description: 'Browse role-specific ERP documentation.' }, { title: 'Contact support', description: 'Create a ticket with MSR’s support team.' }]));
document.querySelector('#profileButton').addEventListener('click', () => openModal('Arjun Singh', 'Founder / Super Admin. Your access includes every company workspace and approval queue.', [{ title: 'Manage profile', description: 'Change your personal account preferences.' }, { title: 'Access & permissions', description: 'Review roles, users and audit access.' }]));
document.addEventListener('keydown', event => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); document.querySelector('#searchButton').click(); } if (event.key === 'Escape') closeModal(); });

injectIcons();
bindDynamicActions();
if (window.location.hash) { const target = window.location.hash.slice(1); if (target === 'dashboard') renderDashboard(); else if (target === 'approvals') showApprovals(); else if (views[target]) renderModule(target); }
