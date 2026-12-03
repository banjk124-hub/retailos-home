import type { Page } from '@playwright/test';

export const authTestProfiles = {
  owner: {
    userId: '00000000-0000-4000-8000-000000000001',
    name: 'Trương Dương',
    employeeCode: '20286233',
    department: 'FMCG',
    departmentId: 'fmcg',
    role: 'owner',
  },
  admin: {
    userId: '00000000-0000-4000-8000-000000000002',
    name: 'Nhân viên Admin QA',
    employeeCode: '90000001',
    department: 'FMCG',
    departmentId: 'fmcg',
    role: 'admin',
  },
  manager: {
    userId: '00000000-0000-4000-8000-000000000003',
    name: 'Nhân viên Quản lý QA',
    employeeCode: '90000002',
    department: 'FMCG',
    departmentId: 'fmcg',
    role: 'manager',
  },
  staff: {
    userId: '00000000-0000-4000-8000-000000000004',
    name: 'Nhân viên Staff QA',
    employeeCode: '90000003',
    department: 'FMCG',
    departmentId: 'fmcg',
    role: 'staff',
  },
} as const;

export type AuthTestRole = keyof typeof authTestProfiles;

export const auditSession = {
  name: authTestProfiles.owner.name,
  employeeCode: authTestProfiles.owner.employeeCode,
  department: authTestProfiles.owner.department,
  departmentId: authTestProfiles.owner.departmentId,
  signedInAt: '2026-01-01T00:00:00.000Z',
  role: authTestProfiles.owner.role,
};

function createAuthProfile(role: AuthTestRole) {
  const fixture = authTestProfiles[role];
  return {
    user_id: fixture.userId,
    employee_code: fixture.employeeCode,
    display_name: fixture.name,
    department_id: fixture.departmentId,
    role: fixture.role,
    status: 'active',
    must_change_password: false,
    credential_updated_at: '2026-01-01T00:00:00.000Z',
  };
}

/**
 * Seed a Supabase-shaped session and mock only the Worker profile boundary.
 * Defaults to the real first Owner identity. Pass another role only when a test
 * explicitly exercises that role; never infer authorization from localStorage.
 */
export async function seedAuthenticatedSession(page: Page, role: AuthTestRole = 'owner') {
  const fixture = authTestProfiles[role];
  const session = {
    name: fixture.name,
    employeeCode: fixture.employeeCode,
    department: fixture.department,
    departmentId: fixture.departmentId,
    signedInAt: '2026-01-01T00:00:00.000Z',
    role: fixture.role,
  };
  const profile = createAuthProfile(role);

  await page.addInitScript(({ session, profile }) => {
    const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60;
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
    localStorage.setItem('retailos.supabase.auth.v1', JSON.stringify({
      access_token: 'playwright-access-token',
      refresh_token: 'playwright-refresh-token',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: expiresAt,
      user: {
        id: profile.user_id,
        aud: 'authenticated',
        role: 'authenticated',
        email: 'playwright@auth.retailos.invalid',
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: {},
        created_at: '2026-01-01T00:00:00.000Z',
      },
    }));
  }, { session, profile });

  await page.route('**/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ profile }),
    });
  });
}
