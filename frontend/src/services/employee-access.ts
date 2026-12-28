import type { DemoAccount } from '@/types/auth';
import type { EmployeeRecord } from '@/types/operations';

const EMPLOYEE_DIRECTORY_ROLES = new Set<DemoAccount['role']>([
  'SUPER_ADMIN',
  'ADMIN',
  'GENERAL_MANAGER',
]);

const SALARY_VIEW_ROLES = new Set<DemoAccount['role']>([
  'SUPER_ADMIN',
  'ADMIN',
  'GENERAL_MANAGER',
]);

export function getVisibleEmployees(
  employees: EmployeeRecord[],
  user: DemoAccount | null
): EmployeeRecord[] {
  if (!user) return [];
  if (EMPLOYEE_DIRECTORY_ROLES.has(user.role)) return employees;
  if (user.role === 'SALES_MANAGER') {
    return employees.filter((employee) => employee.reportingManager === user.name);
  }
  if (user.role === 'SALES_EMPLOYEE') {
    return employees.filter((employee) => employee.employeeId === user.employeeId);
  }
  return [];
}

export function canViewEmployeeSalary(user: DemoAccount | null): boolean {
  return !!user && SALARY_VIEW_ROLES.has(user.role);
}
