import type { DepartmentId } from './department';

/** Minimal employee identity shared across application features. Authentication owns its creation and lifecycle. */
export type EmployeeRole = 'owner' | 'admin' | 'manager' | 'staff';

export type EmployeeSession = {
  /** Server-owned role. Omitted from the persisted offline identity snapshot. */
  role?: EmployeeRole;
  name: string;
  employeeCode: string;
  department: string;
  departmentId: DepartmentId;
  signedInAt: string;
};
