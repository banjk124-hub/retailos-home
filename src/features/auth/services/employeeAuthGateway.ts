import type { DepartmentId } from '../../../shared/domain/department';
import type { EmployeeSession, EmployeePosition, EmploymentType } from '../../../shared/domain/employee';
import { getDepartment } from '../../../shared/config/departments';
import { supabaseClient } from './supabaseClient';

export type EmployeeAuthProfile = {
  user_id: string;
  employee_code: string;
  display_name: string;
  department_id: DepartmentId;
  role: 'owner' | 'employee';
  position_code: EmployeePosition | null;
  employment_type: EmploymentType | null;
  status: 'active' | 'suspended';
  must_change_password: boolean;
  credential_updated_at: string;
};

type SupabaseSessionPayload = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
};

type WorkerLoginResponse = {
  session?: SupabaseSessionPayload;
  profile?: EmployeeAuthProfile;
  error?: string;
};

const authApiBaseUrl = (import.meta.env.VITE_AUTH_API_BASE_URL?.trim() ?? '').replace(/\/+$/, '');

function workerUrl(path: string): string {
  return `${authApiBaseUrl}${path}`;
}

async function readWorkerError(response: Response, fallback: string): Promise<string> {
  const payload = await response.json().catch(() => null) as { error?: unknown } | null;
  return typeof payload?.error === 'string' ? payload.error : fallback;
}

export function toEmployeeSession(profile: EmployeeAuthProfile): EmployeeSession | null {
  const department = getDepartment(profile.department_id);
  if (!department || profile.status !== 'active') return null;
  return {
    name: profile.display_name,
    employeeCode: profile.employee_code,
    role: profile.role === 'owner' ? 'owner' : 'staff',
    systemRole: profile.role,
    positionCode: profile.position_code,
    employmentType: profile.employment_type,
    department: department.label,
    departmentId: department.id,
    signedInAt: new Date().toISOString(),
  };
}

export async function authenticateEmployee(input: {
  employeeCode: string;
  password: string;
}): Promise<
  | { ok: true; profile: EmployeeAuthProfile; employee: EmployeeSession; mustChangePassword: boolean }
  | { ok: false; message: string }
> {
  if (!authApiBaseUrl || !supabaseClient) {
    return { ok: false, message: 'Dịch vụ đăng nhập chưa được cấu hình cho môi trường này.' };
  }

  try {
    const response = await fetch(workerUrl('/auth/login'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({
        employeeCode: input.employeeCode.trim(),
        password: input.password,
      }),
    });
    if (!response.ok) {
      return { ok: false, message: await readWorkerError(response, 'Không thể xác thực tài khoản.') };
    }

    const payload = await response.json() as WorkerLoginResponse;
    if (!payload.session || !payload.profile) {
      return { ok: false, message: 'Phản hồi xác thực không đầy đủ. Vui lòng thử lại.' };
    }

    const { error } = await supabaseClient.auth.setSession({
      access_token: payload.session.access_token,
      refresh_token: payload.session.refresh_token,
    });
    if (error) {
      await supabaseClient.auth.signOut({ scope: 'local' }).catch(() => undefined);
      return { ok: false, message: 'Không thể khởi tạo phiên làm việc an toàn. Vui lòng thử lại.' };
    }

    const employee = toEmployeeSession(payload.profile);
    if (!employee) {
      await supabaseClient.auth.signOut({ scope: 'local' }).catch(() => undefined);
      return { ok: false, message: 'Hồ sơ nhân viên chưa được cấu hình hợp lệ.' };
    }

    return {
      ok: true,
      profile: payload.profile,
      employee,
      mustChangePassword: payload.profile.must_change_password,
    };
  } catch {
    return {
      ok: false,
      message: navigator.onLine
        ? 'Không thể kết nối dịch vụ xác thực. Vui lòng thử lại.'
        : 'Đăng nhập bằng tài khoản được cấp cần kết nối mạng.',
    };
  }
}

export async function getCurrentEmployeeProfile(accessToken: string): Promise<EmployeeAuthProfile | null> {
  if (!authApiBaseUrl) return null;
  const response = await fetch(workerUrl('/auth/me'), {
    method: 'GET',
    headers: { authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const payload = await response.json() as { profile?: EmployeeAuthProfile };
  return payload.profile ?? null;
}

export async function changeEmployeePassword(input: {
  accessToken: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!authApiBaseUrl) return { ok: false, message: 'Dịch vụ xác thực chưa được cấu hình.' };
  try {
    const response = await fetch(workerUrl('/auth/change-password'), {
      method: 'POST',
      headers: {
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
      },
      cache: 'no-store',
      body: JSON.stringify({
        currentPassword: input.currentPassword,
        password: input.newPassword,
      }),
    });
    if (!response.ok) {
      return { ok: false, message: await readWorkerError(response, 'Không thể cập nhật mật khẩu.') };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: 'Không thể kết nối dịch vụ xác thực. Vui lòng thử lại.' };
  }
}

export async function signOutCurrentDevice(): Promise<void> {
  if (!supabaseClient) return;
  await supabaseClient.auth.signOut({ scope: 'local' }).catch(() => undefined);
}


export type ManagedEmployeeAccount = {
  user_id: string;
  employee_code: string;
  display_name: string;
  department_id: DepartmentId;
  role: 'owner' | 'employee';
  position_code: EmployeePosition | null;
  employment_type: EmploymentType | null;
  status: 'active' | 'suspended';
  must_change_password: boolean;
  created_at: string;
};

type AdminAccountResult =
  | { ok: true; accounts?: ManagedEmployeeAccount[]; temporaryPassword?: string }
  | { ok: false; message: string };

async function adminRequest<T>(path: string, init: RequestInit = {}): Promise<
  | { ok: true; data: T }
  | { ok: false; message: string }
> {
  if (!authApiBaseUrl || !supabaseClient) {
    return { ok: false, message: 'Dịch vụ quản lý tài khoản chưa được cấu hình.' };
  }
  const { data, error } = await supabaseClient.auth.getSession();
  const accessToken = data.session?.access_token;
  if (error || !accessToken) return { ok: false, message: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.' };
  try {
    const response = await fetch(workerUrl(path), {
      ...init,
      headers: {
        authorization: `Bearer ${accessToken}`,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...init.headers,
      },
      cache: 'no-store',
    });
    if (!response.ok) return { ok: false, message: await readWorkerError(response, 'Không thể thực hiện thao tác tài khoản.') };
    const result = await response.json().catch(() => ({})) as T;
    return { ok: true, data: result };
  } catch {
    return { ok: false, message: 'Không thể kết nối dịch vụ quản lý tài khoản.' };
  }
}

export async function getEmployeeAccountsRevision(): Promise<
  | { ok: true; revision: string }
  | { ok: false; message: string }
> {
  const result = await adminRequest<{ revision: string }>('/admin/accounts/revision');
  if (!result.ok) return result;
  return typeof result.data.revision === 'string'
    ? { ok: true, revision: result.data.revision }
    : { ok: false, message: 'Phản hồi phiên bản danh sách tài khoản không hợp lệ.' };
}

export async function listEmployeeAccounts(): Promise<AdminAccountResult> {
  const result = await adminRequest<{ accounts: ManagedEmployeeAccount[] }>('/admin/accounts');
  return result.ok ? { ok: true, accounts: result.data.accounts ?? [] } : result;
}


export type BatchAccountInput = {
  action: 'create' | 'update' | 'suspend' | 'activate';
  employeeCode: string;
  displayName?: string;
  departmentId?: DepartmentId;
  positionCode?: EmployeePosition;
  employmentType?: EmploymentType | null;
};

export type BatchAccountRowResult = {
  index: number;
  employeeCode: string;
  status: 'created' | 'updated' | 'suspended' | 'activated' | 'failed';
  error?: string;
  temporaryPassword?: string;
};

export async function batchEmployeeAccounts(items: BatchAccountInput[]): Promise<
  | { ok: true; results: BatchAccountRowResult[]; summary: { total: number; created: number; updated: number; suspended: number; activated: number; failed: number } }
  | { ok: false; message: string }
> {
  const result = await adminRequest<{
    results: BatchAccountRowResult[];
    summary: { total: number; created: number; updated: number; suspended: number; activated: number; failed: number };
  }>('/admin/accounts/batch', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
  return result.ok
    ? { ok: true, results: result.data.results ?? [], summary: result.data.summary }
    : result;
}

export async function createEmployeeAccount(input: {
  employeeCode: string;
  displayName: string;
  departmentId: DepartmentId;
  positionCode: EmployeePosition;
  employmentType?: EmploymentType | null;
}): Promise<AdminAccountResult> {
  const result = await adminRequest<{ temporaryPassword: string }>('/admin/accounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return result.ok ? { ok: true, temporaryPassword: result.data.temporaryPassword } : result;
}

export async function resetEmployeePassword(userId: string): Promise<AdminAccountResult> {
  const result = await adminRequest<{ temporaryPassword: string }>(`/admin/accounts/${encodeURIComponent(userId)}/reset-password`, {
    method: 'POST',
  });
  return result.ok ? { ok: true, temporaryPassword: result.data.temporaryPassword } : result;
}

export async function suspendEmployeeAccount(userId: string): Promise<AdminAccountResult> {
  const result = await adminRequest<{ success: boolean }>(`/admin/accounts/${encodeURIComponent(userId)}/suspend`, {
    method: 'POST',
  });
  return result.ok ? { ok: true } : result;
}

export async function activateEmployeeAccount(userId: string): Promise<AdminAccountResult> {
  const result = await adminRequest<{ success: boolean }>(`/admin/accounts/${encodeURIComponent(userId)}/activate`, {
    method: 'POST',
  });
  return result.ok ? { ok: true } : result;
}

export async function updateEmployeeAccount(userId: string, input: {
  displayName: string;
  departmentId: DepartmentId;
  positionCode: EmployeePosition;
  employmentType?: EmploymentType | null;
}): Promise<AdminAccountResult> {
  const result = await adminRequest<{ success: boolean }>(`/admin/accounts/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return result.ok ? { ok: true } : result;
}

export async function deleteEmployeeAccount(userId: string): Promise<AdminAccountResult> {
  const result = await adminRequest<{ success: boolean }>(`/admin/accounts/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
  return result.ok ? { ok: true } : result;
}
