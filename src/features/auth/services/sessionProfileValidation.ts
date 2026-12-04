import type { EmployeeAuthProfile } from './employeeAuthGateway';

export type SessionProfileValidation =
  | { kind: 'valid'; profile: EmployeeAuthProfile }
  | { kind: 'unauthorized' }
  | { kind: 'unavailable'; status?: number };

const authApiBaseUrl = (import.meta.env.VITE_AUTH_API_BASE_URL?.trim() ?? '').replace(/\\/+$/, '');

export async function validateEmployeeSession(accessToken: string, signal?: AbortSignal): Promise<SessionProfileValidation> {
  if (!authApiBaseUrl) return { kind: 'unavailable' };

  try {
    const response = await fetch(authApiBaseUrl + '/auth/me', {
      method: 'GET',
      headers: { authorization: 'Bearer ' + accessToken },
      cache: 'no-store',
      signal,
    });

    if (response.status === 401) return { kind: 'unauthorized' };
    if (!response.ok) return { kind: 'unavailable', status: response.status };

    const payload = await response.json().catch(() => null) as { profile?: EmployeeAuthProfile } | null;
    if (!payload?.profile) return { kind: 'unavailable', status: response.status };
    return { kind: 'valid', profile: payload.profile };
  } catch {
    return { kind: 'unavailable' };
  }
}
