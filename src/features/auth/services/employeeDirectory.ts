import type { DepartmentId } from '../../../shared/domain/department';

/**
 * Legacy offline export fallback only.
 * This list is never used to authenticate, provision, authorize or disable employee accounts.
 * New sign-ins and online sessions always use the server-verified employee profile.
 * Keep only while older offline Stocktake sessions still need their employee-code mapping.
 */
export type LocalEmployeeRecord = {
  name: string;
  employeeCode: string;
  departmentId: DepartmentId;
  active?: boolean;
};

export const LOCAL_EMPLOYEE_DIRECTORY: LocalEmployeeRecord[] = [
  { name: 'Trương Dương', employeeCode: '20286233', departmentId: 'fmcg' },
  { name: 'Thiên Phú', employeeCode: '20401122', departmentId: 'fmcg' },
  { name: 'Hoàng An', employeeCode: '20401122', departmentId: 'fmcg' },
];

export function findLocalEmployeeByCode(employeeCode: string): LocalEmployeeRecord | undefined {
  const normalizedCode = employeeCode.trim().toLocaleLowerCase('vi');
  if (!normalizedCode) return undefined;

  return LOCAL_EMPLOYEE_DIRECTORY.find((employee) =>
    employee.employeeCode.toLocaleLowerCase('vi') === normalizedCode && employee.active !== false,
  );
}
