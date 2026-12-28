import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import * as XLSX from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(FRONTEND_DIR, '..');
const BACKEND_DIR = path.join(REPO_ROOT, 'MSR-Aroma-Backend', 'backend');

const requireFromBackend = createRequire(path.join(BACKEND_DIR, 'package.json'));
const { PrismaClient } = requireFromBackend('@prisma/client');
const { hashPassword } = requireFromBackend('./dist/core.js');
const { provisionProductPermissions } = requireFromBackend('./dist/modules/products/product-permissions.js');
const { provisionCommercePermissions } = requireFromBackend('./dist/modules/commerce/commerce-permissions.js');
const { provisionErpCompletionPermissions } = requireFromBackend('./dist/modules/permissions/erp-completion-permissions.js');

function loadEnvMap(filePath) {
  const out = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

function verifyPdfFile(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length > 500, `Expected PDF file > 500 bytes, got ${buf.length}`);
  assert.equal(buf.subarray(0, 5).toString('utf8'), '%PDF-', `Expected %PDF- header in ${filePath}`);
}

function verifyXlsxFile(filePath, requiredText) {
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length > 500, `Expected XLSX file > 500 bytes, got ${buf.length}`);
  const wb = XLSX.read(buf, { type: 'buffer' });
  assert.ok(wb.SheetNames.length > 0, `Expected sheets in ${filePath}`);
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  const text = JSON.stringify(XLSX.utils.sheet_to_json(firstSheet, { header: 1 }));
  if (requiredText) {
    assert.ok(text.includes(requiredText), `Expected "${requiredText}" in ${filePath}, got ${text.slice(0, 400)}`);
  }
}

async function selectRadixOption(page, triggerLocator, optionMatcher) {
  await triggerLocator.click();
  await page.getByRole('option', { name: optionMatcher }).first().click();
}

test.describe.serial('MSR Aroma Complete Authenticated Browser Acceptance Suite', () => {
  const backendEnvFile = loadEnvMap(path.join(BACKEND_DIR, '.env'));
  const dbName = `msr_test_e2e_${Date.now()}`;
  const adminUrl = new URL(backendEnvFile.DATABASE_URL);
  assert.ok(['127.0.0.1', 'localhost'].includes(adminUrl.hostname), 'E2E DB must be local');
  adminUrl.pathname = `/${dbName}`;

  const runtimeUrl = new URL(adminUrl.toString());
  runtimeUrl.username = 'msr_app';
  runtimeUrl.password = backendEnvFile.APP_DB_PASSWORD;

  const backendEnv = {
    ...process.env,
    ...backendEnvFile,
    NODE_ENV: 'test',
    INTEGRATION_TEST_MODE: 'true',
    PORT: '4000',
    FRONTEND_ORIGIN: 'http://127.0.0.1:3100,http://localhost:3100',
    DATABASE_URL: runtimeUrl.toString(),
  };

  const founderEmail = 'founder@e2e.test';
  const founderPassword = 'Founder-E2e-Password-9!';
  const caEmail = 'ca@e2e.test';
  const caPassword = 'Ca-E2e-Password-9!';
  const empEmail = 'anil@e2e.test';
  const empPermanentPassword = 'Anil-E2e-Password-9!';
  let empTempPassword = '';

  let db;
  let backendProc = null;
  let frontendProc = null;
  let serverLog = '';
  let createdInvoiceId = '';

  function runSync(cmd, args, cwd, env = process.env) {
    const res = spawnSync(cmd, args, { cwd, env, encoding: 'utf8' });
    if (res.status !== 0) {
      throw new Error(`${cmd} ${args.join(' ')} failed (${res.status}):\n${res.stdout}\n${res.stderr}`);
    }
    return res;
  }

  async function startBackend() {
    backendProc = spawn(process.execPath, ['dist/main.js'], {
      cwd: BACKEND_DIR,
      env: backendEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    backendProc.stdout.on('data', (d) => { serverLog += d.toString(); });
    backendProc.stderr.on('data', (d) => { serverLog += d.toString(); });
    for (let i = 0; i < 120; i += 1) {
      try {
        const r = await fetch('http://127.0.0.1:4000/api/v1/health');
        if (r.ok) return;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error(`E2E backend failed to become healthy:\n${serverLog}`);
  }

  async function stopBackend() {
    if (!backendProc) return;
    backendProc.kill();
    await new Promise((r) => setTimeout(r, 800));
    backendProc = null;
  }

  async function startFrontend() {
    frontendProc = spawn(
      process.execPath,
      [path.join(FRONTEND_DIR, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', '3100', '-H', '127.0.0.1'],
      {
        cwd: FRONTEND_DIR,
        env: { ...process.env, NODE_ENV: 'production' },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    frontendProc.stdout.on('data', (d) => { serverLog += d.toString(); });
    frontendProc.stderr.on('data', (d) => { serverLog += d.toString(); });
    for (let i = 0; i < 120; i += 1) {
      try {
        const r = await fetch('http://127.0.0.1:3100/login');
        if (r.ok) return;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error(`E2E frontend failed to become healthy:\n${serverLog}`);
  }

  test.beforeAll(async () => {
    runSync('docker', ['compose', 'exec', '-T', 'db', 'createdb', '-U', 'msr', dbName], BACKEND_DIR);
    runSync(
      process.execPath,
      ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
      BACKEND_DIR,
      { ...process.env, ...backendEnvFile, DATABASE_URL: adminUrl.toString() }
    );
    runSync(
      'docker',
      [
        'compose', 'exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'msr', '-d', dbName,
        '-c', 'GRANT USAGE ON SCHEMA public TO msr_app; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO msr_app;',
      ],
      BACKEND_DIR
    );

    db = new PrismaClient({ datasources: { db: { url: adminUrl.toString() } } });
    await provisionProductPermissions(db);
    await provisionCommercePermissions(db);
    await provisionErpCompletionPermissions(db);
    await db.permission.createMany({
      data: [
        { resource: 'parties', action: 'VIEW' },
        { resource: 'parties', action: 'CREATE' },
        { resource: 'parties', action: 'UPDATE' },
        { resource: 'users', action: 'VIEW' },
        { resource: 'roles', action: 'VIEW' },
        { resource: 'audit_logs', action: 'VIEW' },
      ],
      skipDuplicates: true,
    });
    const partyView = await db.permission.findUniqueOrThrow({ where: { resource_action: { resource: 'parties', action: 'VIEW' } } });
    const partyCreate = await db.permission.findUniqueOrThrow({ where: { resource_action: { resource: 'parties', action: 'CREATE' } } });
    await db.rolePermission.createMany({
      data: [
        { role: 'SALES_EMPLOYEE', permissionId: partyView.id },
        { role: 'SALES_EMPLOYEE', permissionId: partyCreate.id },
        { role: 'CA', permissionId: partyView.id },
      ],
      skipDuplicates: true,
    });

    await db.company.create({ data: { id: 'e2e-co', name: 'MSR AROMA PRIVATE LIMITED' } });
    const founderHash = await hashPassword(founderPassword);
    const caHash = await hashPassword(caPassword);

    const founder = await db.user.create({
      data: {
        companyId: 'e2e-co',
        email: founderEmail,
        employeeId: 'SA-001',
        name: 'Arjun Founder',
        role: 'SUPER_ADMIN',
        passwordHash: founderHash,
        designation: 'Founder & Managing Director',
        territory: 'All India',
      },
    });
    await db.user.create({
      data: {
        companyId: 'e2e-co',
        email: caEmail,
        employeeId: 'CA-001',
        name: 'Raghav CA',
        role: 'CA',
        passwordHash: caHash,
        designation: 'Chartered Accountant',
      },
    });

    const allPerms = await db.permission.findMany();
    await db.userPermissionOverride.createMany({
      data: allPerms.map((p) => ({ userId: founder.id, permissionId: p.id, allowed: true })),
      skipDuplicates: true,
    });

    // Warehouse + UOM + Company Settings baseline
    await db.warehouse.create({
      data: { companyId: 'e2e-co', code: 'HYD-MAIN', name: 'Hyderabad Central Warehouse', city: 'Hyderabad', state: 'Telangana', active: true },
    });
    await db.unitOfMeasurement.create({
      data: { companyId: 'e2e-co', name: 'Grams', code: 'G', active: true },
    });

    await startBackend();
    await startFrontend();
  });

  test.afterAll(async () => {
    await stopBackend();
    if (frontendProc) {
      frontendProc.kill();
      await new Promise((r) => setTimeout(r, 400));
    }
    if (db) await db.$disconnect();
  });

  async function loginViaUi(page, identifier, password) {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /Sign in/i })).toBeEnabled();
    await page.locator('#identifier').fill(identifier);
    await page.locator('#password').fill(password);
    await page.getByRole('button', { name: /Sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
    await expect(page.locator('#mfa-code')).toHaveCount(0);
  }

  async function logoutViaUi(page) {
    await page.locator('header').getByRole('button').last().click();
    await page.getByRole('menuitem', { name: /Sign out/i }).click();
    await page.waitForURL((url) => url.pathname === '/login');
  }

  test('Full ERP E2E: Password-Only Auth, Settings, Employee, Dealer, Product/SKU/Price/Tax, Opening Stock, 1018.50 Invoice, Payments, Returns, Reports, PDF/XLSX & Restart Persistence', async ({ page }, testInfo) => {
    const runtimeErrors = [];
    const serverErrors = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        if (!txt.includes('401 (Unauthorized)') && !txt.includes('404 (Not Found)')) {
          runtimeErrors.push(txt);
        }
      }
    });

    const dlDir = path.join(testInfo.outputDir, 'downloads');
    fs.mkdirSync(dlDir, { recursive: true });
    async function saveDownload(triggerPromise) {
      const [dl] = await Promise.all([page.waitForEvent('download'), triggerPromise]);
      const dest = path.join(dlDir, `${randomUUID()}-${dl.suggestedFilename()}`);
      await dl.saveAs(dest);
      return { path: dest, filename: dl.suggestedFilename() };
    }

    // 1. Invalid login rejection + Valid Founder MFA login + Session persistence + Logout
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /Sign in/i })).toBeEnabled();
    await page.locator('#identifier').fill(founderEmail);
    await page.locator('#password').fill('Wrong-Password-123!');
    await page.getByRole('button', { name: /Sign in/i }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    await loginViaUi(page, founderEmail, founderPassword);
    await expect(page).toHaveURL(/\/dashboard/);
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard/);
    await logoutViaUi(page);
    await loginViaUi(page, founderEmail, founderPassword);

    // 2. Settings & Approval Policies persistence (configure Default Dispatch Warehouse)
    await page.goto('/settings');
    await expect(page.getByText('Company Profile & GST Registration')).toBeVisible();
    const whField = page.locator('div', { has: page.getByText('Default Dispatch Warehouse') }).last();
    await selectRadixOption(page, whField.getByRole('combobox'), /HYD-MAIN/i);
    await page.getByRole('button', { name: /Save Settings/i }).click();
    await page.reload();
    await expect(page.getByText('Company Profile & GST Registration')).toBeVisible();
    await expect(page.getByText(/HYD-MAIN/).first()).toBeVisible();

    await page.goto('/settings/approvals');
    await expect(page.getByText('Sales Invoice Approval')).toBeVisible();

    // 3. Employee Creation + Refresh Persistence
    await page.goto('/employees');
    await page.getByRole('button', { name: /Register Employee/i }).click();
    await page.locator('#emp-name').fill('Anil Sharma');
    await page.locator('#emp-email').fill(empEmail);
    await page.locator('#emp-terr').fill('Hyderabad West');
    await page.locator('#emp-target').fill('50000');
    await page.getByRole('button', { name: /Create Employee|Register Employee/i }).last().click();
    const codeEl = page.locator('code').first();
    await codeEl.waitFor({ state: 'visible' });
    empTempPassword = (await codeEl.innerText()).trim();
    assert.ok(empTempPassword.length >= 12, 'Expected issued initial employee password');
    await page.reload();
    await expect(page.getByText('Anil Sharma').first()).toBeVisible();

    // 4. Dealer Registration + Refresh Persistence + Excel Export
    await page.goto('/dealers');
    await page.getByRole('button', { name: /Add Dealer/i }).click();
    await page.locator('#party-name').waitFor({ state: 'visible' });
    await page.locator('#party-name').fill('Sri Venkateswara Traders');
    await page.locator('#party-contact').fill('Venkatesh Rao');
    await expect(page.locator('#party-name')).toHaveValue('Sri Venkateswara Traders');
    await page.locator('#party-mobile').fill('+919849055555');
    await page.locator('#party-city').fill('Hyderabad');
    await page.locator('#party-state').fill('Telangana');
    await page.locator('#party-territory').fill('Hyderabad West');
    // Assign dealer to Anil Sharma
    const assignSection = page.locator('div', { has: page.getByText('Assigned Employee') }).last();
    await selectRadixOption(page, assignSection.getByRole('combobox'), /Anil Sharma/i);
    await page.locator('#party-credit').fill('100000');
    await page.getByRole('button', { name: /Register Dealer/i }).click();
    await expect(page.getByRole('link', { name: 'Sri Venkateswara Traders' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Sri Venkateswara Traders' })).toBeVisible();

    const dealerXlsx = await saveDownload(page.getByRole('button', { name: /Export Excel/i }).click());
    verifyXlsxFile(dealerXlsx.path, 'Sri Venkateswara Traders');

    // 5. Product + SKU + Price (₹50) + Tax (5% verified by CA)
    await page.goto('/products');
    await page.locator('#product-name').fill('MSR Chilli Powder');
    await page.locator('#kind').selectOption('FINISHED_GOODS');
    await page.getByRole('button', { name: 'Save Product' }).click();
    await page.reload();
    await expect(page.getByText('MSR Chilli Powder').first()).toBeVisible();

    await page.locator('#sku-product').selectOption({ label: 'MSR Chilli Powder' });
    await page.locator('#pack').fill('100');
    await page.locator('#unit').selectOption({ label: 'Grams (G)' });
    await page.locator('#mrp-rs').fill('60');
    await page.getByRole('button', { name: 'Save SKU' }).click();
    await page.reload();
    await expect(page.getByText(/MSR Chilli Powder/).first()).toBeVisible();

    // Set Pricing = ₹50 for RETAILER channel (default for RETAILER dealer)
    await page.getByRole('tab', { name: /Price List & History/i }).click();
    const skuOptionValue = await page.locator('#price-sku option').nth(1).getAttribute('value');
    await page.locator('#price-sku').selectOption(skuOptionValue);
    await page.locator('#channel').selectOption('RETAILER');
    await page.locator('#price-rs').fill('50');
    await page.locator('#price-reason').fill('Standard launch rate');
    await page.getByRole('button', { name: /Save Price Update/i }).click();
    await expect(page.getByText('₹50').first()).toBeVisible();

    const priceXlsx = await saveDownload(page.getByRole('button', { name: /Price List Excel/i }).click());
    verifyXlsxFile(priceXlsx.path, 'MSR Chilli Powder');

    // Configure 5% GST on Tax tab -> verify as CA
    await page.getByRole('tab', { name: /Tax Configurations/i }).click();
    const taxForm = page.locator('form', { has: page.getByRole('button', { name: /Save Tax Configuration/i }) });
    await taxForm.locator('input[type="number"]').first().fill('5');
    await page.getByRole('button', { name: /Save Tax Configuration/i }).click();
    await expect(page.getByText('Pending Verification').first()).toBeVisible();

    await logoutViaUi(page);
    await loginViaUi(page, caEmail, caPassword);
    await page.goto('/products');
    await page.getByRole('tab', { name: /Tax Configurations/i }).click();
    await page.getByRole('button', { name: 'Verify' }).first().click();
    await expect(page.getByText('Verified', { exact: true }).first()).toBeVisible();
    await logoutViaUi(page);

    // 6. Opening Stock = 100 packets (Founder)
    await loginViaUi(page, founderEmail, founderPassword);
    await page.goto('/inventory');
    const inwardForm = page.locator('form').first();
    const invSkuVal = await inwardForm.locator('select').nth(0).locator('option').nth(1).getAttribute('value');
    const invWhVal = await inwardForm.locator('select').nth(1).locator('option').nth(1).getAttribute('value');
    await inwardForm.locator('select').nth(0).selectOption(invSkuVal);
    await inwardForm.locator('select').nth(1).selectOption(invWhVal);
    await inwardForm.locator('input').nth(0).fill('100');
    await inwardForm.locator('input').nth(1).fill('BATCH-CH-100');
    await page.getByRole('button', { name: /Record as Opening Stock/i }).click();
    await expect(page.getByText('BATCH-CH-100').first()).toBeVisible();
    const invXlsx = await saveDownload(page.getByRole('button', { name: /Export Excel/i }).click());
    verifyXlsxFile(invXlsx.path, 'BATCH-CH-100');
    await logoutViaUi(page);

    // 7. Sales Employee first-time password change + Create Invoice (20 @ ₹50, 3% discount, 5% GST -> ₹1,018.50) + Permission Denial Check
    await page.goto('/login');
    await page.locator('#identifier').fill(empEmail);
    await page.locator('#password').fill(empTempPassword);
    await page.getByRole('button', { name: /Sign in/i }).click();
    await page.waitForURL((url) => url.pathname === '/change-password');
    await page.locator('#current-password').fill(empTempPassword);
    await page.locator('#new-password').fill(empPermanentPassword);
    await page.locator('#confirm-password').fill(empPermanentPassword);
    await page.getByRole('button', { name: /Update password/i }).click();
    await page.waitForURL((url) => url.pathname === '/login');

    await loginViaUi(page, empEmail, empPermanentPassword);
    // Permission restriction check
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/unauthorized/);

    // Employee creates invoice: 20 qty, 3% discount
    await page.goto('/sales-invoices/new');
    await page.locator('input').nth(0).fill('20');
    await page.locator('input').nth(1).fill('3');
    await page.getByRole('button', { name: /Submit for Approval/i }).click();
    await expect(page).toHaveURL(/\/sales-invoices$/);
    await expect(page.getByText('Pending Discount Approval').first()).toBeVisible();
    await expect(page.getByText('₹1,018.50').first()).toBeVisible();

    // Pending invoice must leave dealer outstanding = ₹0
    await page.goto('/outstanding');
    await expect(page.getByText('₹1,018.50')).toHaveCount(0);
    await logoutViaUi(page);

    // 8. Founder approves Discount -> pending Bill Approval (stock still 100) -> approves Bill -> stock 80, outstanding ₹1,018.50 + Invoice PDF
    await loginViaUi(page, founderEmail, founderPassword);
    await page.goto('/sales-invoices');
    await page.getByRole('button', { name: 'Approve Discount' }).first().click();
    await expect(page.getByText('Pending Bill Approval').first()).toBeVisible();
    await page.goto('/inventory');
    await expect(page.locator('table tbody td', { hasText: /^100$/ }).first()).toBeVisible();

    await page.goto('/sales-invoices');
    await page.getByRole('button', { name: 'Approve', exact: true }).first().click();
    await expect(page.locator('table tbody').getByText('Approved', { exact: true }).first()).toBeVisible();
    const viewHref = await page.getByRole('link', { name: 'View' }).first().getAttribute('href');
    createdInvoiceId = viewHref?.split('/').pop() ?? '';

    const invPdf = await saveDownload(page.getByRole('button', { name: 'PDF' }).first().click());
    verifyPdfFile(invPdf.path);

    // Remaining stock = 80
    await page.goto('/inventory');
    await expect(page.locator('table tbody td', { hasText: /^80$/ }).first()).toBeVisible();

    // Outstanding = ₹1,018.50
    await page.goto('/outstanding');
    await expect(page.getByText('₹1,018.50').first()).toBeVisible();

    // 9. Sales Employee submits ₹500 Payment (outstanding stays ₹1,018.50 while pending) + Multi-line Sales Return
    await logoutViaUi(page);
    await loginViaUi(page, empEmail, empPermanentPassword);

    await page.goto('/payments/new');
    await page.locator('input').nth(0).fill('500');
    await page.locator('input').nth(1).fill('UPI-E2E-500');
    await page.getByRole('button', { name: /Submit for Approval/i }).click();
    await expect(page).toHaveURL(/\/receive-payments/);
    await expect(page.getByText('Pending Approval').first()).toBeVisible();

    await page.goto('/outstanding');
    await expect(page.getByText('₹1,018.50').first()).toBeVisible();

    await page.goto('/sales-returns');
    await page.getByRole('button', { name: /New Return/i }).click();
    await page.locator('#return-invoice').selectOption({ index: 1 });
    await page.locator('table tbody input[type="number"]').first().fill('2');
    await page.getByPlaceholder('Optional').first().fill('BATCH-CH-100');
    await page.locator('#return-reason').fill('Damaged outer box');
    await page.getByRole('button', { name: /Submit Return/i }).click();
    await expect(page.locator('table tbody').getByText('PENDING APPROVAL').first()).toBeVisible();

    await logoutViaUi(page);

    // 10. Founder approves Payment (₹1,018.50 -> ₹518.50) + Receipt PDF + Ledger PDF/Excel + approves Sales Return (80 -> 82) + Credit Note PDF
    await loginViaUi(page, founderEmail, founderPassword);

    await page.goto('/receive-payments');
    await page.getByRole('button', { name: 'Approve', exact: true }).first().click();
    await expect(page.locator('table tbody').getByText('Cleared', { exact: true }).first()).toBeVisible();
    const rctPdf = await saveDownload(page.getByRole('button', { name: 'Receipt PDF' }).first().click());
    verifyPdfFile(rctPdf.path);

    await page.goto('/outstanding');
    await expect(page.getByText('₹518.50').first()).toBeVisible();

    await page.goto('/ledger');
    await expect(page.getByText('₹1,018.50').first()).toBeVisible();
    await expect(page.getByText('₹500').first()).toBeVisible();
    await expect(page.getByText('₹518.50').first()).toBeVisible();
    const stmtPdf = await saveDownload(page.getByRole('button', { name: /Statement PDF/i }).click());
    verifyPdfFile(stmtPdf.path);
    const ledgerXlsx = await saveDownload(page.getByRole('button', { name: /^Excel$/i }).click());
    verifyXlsxFile(ledgerXlsx.path, '518.5');

    await page.goto('/sales-returns');
    await page.getByRole('button', { name: 'Approve', exact: true }).first().click();
    await expect(page.locator('table tbody').getByText('APPROVED', { exact: true }).first()).toBeVisible();
    await page.getByRole('tab', { name: /Credit Notes/i }).click();
    const cnPdf = await saveDownload(page.getByRole('button', { name: /Download PDF/i }).first().click());
    verifyPdfFile(cnPdf.path);

    await page.goto('/inventory');
    await expect(page.locator('table tbody td', { hasText: /^82$/ }).first()).toBeVisible();

    // 11. Dashboard live totals, Reports PDF + Excel, WhatsApp log persistence, User Guide search
    await page.goto('/dashboard');
    await expect(page.getByText('₹1,018.50').first()).toBeVisible();

    await page.goto('/reports');
    await expect(page.getByText('Approved Sales Report (1)')).toBeVisible();
    const repPdf = await saveDownload(page.getByRole('button', { name: /Download PDF/i }).click());
    verifyPdfFile(repPdf.path);
    const repXlsx = await saveDownload(page.getByRole('button', { name: /Export Excel/i }).click());
    verifyXlsxFile(repXlsx.path, 'Sri Venkateswara Traders');

    await page.goto('/whatsapp');
    await expect(page.locator('#wa-msg')).not.toHaveValue('');
    await page.getByRole('button', { name: /Save Prepared Log Only/i }).click();
    await expect(page.getByText(/Persistent Communication Log \(1\)/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Persistent Communication Log \(1\)/)).toBeVisible();

    await page.goto('/user-guide');
    await page.getByPlaceholder(/Search guide topics/i).fill('Credit Note');
    await expect(page.getByText(/Sales Returns & Credit Notes/i).first()).toBeVisible();

    // 12. True Backend Process Restart Persistence Check against the same isolated PostgreSQL database
    await stopBackend();
    await startBackend();
    await page.goto(`/sales-invoices/${createdInvoiceId}`);
    await expect(page.getByText('₹1,018.50').first()).toBeVisible();
    await page.goto('/dealers');
    await expect(page.getByRole('link', { name: 'Sri Venkateswara Traders' })).toBeVisible();

    assert.deepEqual(runtimeErrors, [], `Browser runtime errors detected: ${runtimeErrors.join('; ')}`);
    assert.deepEqual(serverErrors, [], `HTTP >=500 responses detected: ${serverErrors.join('; ')}`);
  });
});
