import assert from 'node:assert/strict';
import test from 'node:test';
import { canViewEmployeeSalary, getVisibleEmployees } from '../src/services/employee-access.ts';

const employees = [
  { id: 'emp-1', employeeId: 'MSR-EMP-104', reportingManager: 'Ananya Nair' },
  { id: 'emp-2', employeeId: 'MSR-EMP-108', reportingManager: 'Ananya Nair' },
  { id: 'emp-3', employeeId: 'MSR-EMP-112', reportingManager: 'Arjun Singh' },
];

test('sales employees see only their own employee record', () => {
  const visible = getVisibleEmployees(employees, {
    id: 'user-1',
    employeeId: 'MSR-EMP-104',
    name: 'Ramesh Kumar',
    role: 'SALES_EMPLOYEE',
  });
  assert.deepEqual(visible.map((employee) => employee.id), ['emp-1']);
});

test('sales managers see only their direct reports', () => {
  const visible = getVisibleEmployees(employees, {
    id: 'manager-1',
    employeeId: 'MSR-MGR-001',
    name: 'Ananya Nair',
    role: 'SALES_MANAGER',
  });
  assert.deepEqual(visible.map((employee) => employee.id), ['emp-1', 'emp-2']);
});

test('partner roles cannot view employee records or salaries', () => {
  const partner = {
    id: 'dealer-1',
    employeeId: '',
    name: 'Retail Partner',
    role: 'RETAILER',
  };
  assert.deepEqual(getVisibleEmployees(employees, partner), []);
  assert.equal(canViewEmployeeSalary(partner), false);
});

test('only executive roles can view employee salaries', () => {
  assert.equal(canViewEmployeeSalary({ role: 'ADMIN' }), true);
  assert.equal(canViewEmployeeSalary({ role: 'SALES_MANAGER' }), false);
  assert.equal(canViewEmployeeSalary({ role: 'ACCOUNTANT' }), false);
});
