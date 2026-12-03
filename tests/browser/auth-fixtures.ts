import type { Page } from '@playwright/test';

export const auditSession = {
  name: 'Trương Dương',
  employeeCode: '20286233',
  department: 'FMCG',
  departmentId: 'fmcg',
  signedInAt: '2026-01-01T00:00:00.000Z',
  role: 'staff',
};

const authProfile = {
  user_id: '00000000-0000-4000-8000-000000000001',
  employee_code: '20286233',
  display_name: auditSession.name,
  department_id: auditSession.departmentId,
  role: 'staff',
  status: 'active',
  must_change_password: false,
  credential_updated_at: '2026-01-01T00:00:00.000Z',
};

/**
 * Seed a Supabase-shaped session and mock only the Worker profile boundary.
 * The legacy retailos.session.v2 snapshot is presentation cache, not proof of
 * authentication, and must never be used to bypass the Auth gateway.
 */
export async function seedAuthenticatedSession(page: Page) {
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
  }, { session: auditSession, profile: authProfile });

  await page.route('**/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ profile: authProfile }),
    });
  });
}
