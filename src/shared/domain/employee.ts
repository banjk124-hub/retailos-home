import type { DepartmentId } from './department';

/** System authority is intentionally separate from organizational position. */
export type EmployeeRole = 'owner' | 'admin' | 'manager' | 'staff';
export type EmployeePosition = 'sm' | 'dsm' | 'tl' | 'hs' | 'staff';
export type EmploymentType = 'full_time' | 'part_time';

/** Minimal employee identity shared across application features. */
export type EmployeeSession = {
  /** Legacy-compatible presentation role; never use this field as server authorization. */
  role?: EmployeeRole;
  systemRole?: 'owner' | 'employee';
  positionCode?: EmployeePosition | null;
  employmentType?: EmploymentType | null;
  name: string;
  employeeCode: string;
  department: string;
  departmentId: DepartmentId;
  signedInAt: string;
};
