import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN = "https://retailos.example";
const USER_ID = "a9f4b3b0-5e7a-4a4e-a9f5-2e4d9c0a1001";

function makeEnv(overrides = {}) {
  return {
    ALLOWED_ORIGINS: ORIGIN,
    SUPABASE_URL: "https://project.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    SUPABASE_SERVICE_ROLE_KEY: "server-only-test-secret",
    AUTH_IDENTITY_HMAC_SECRET: "test-hmac-secret-not-for-production",
    LOGIN_IP_RATE_LIMIT: { limit: async () => ({ success: true }) },
    LOGIN_ACCOUNT_RATE_LIMIT: { limit: async () => ({ success: true }) },
    ...overrides,
  };
}

function loginRequest(body, origin = ORIGIN) {
  return new Request("https://auth.example/auth/login", {
    method: "POST",
    headers: { origin, "content-type": "application/json", "cf-connecting-ip": "192.0.2.10" },
    body: JSON.stringify(body),
  });
}

test("health endpoint is public but does not allow an untrusted browser origin", async () => {
  const ok = await worker.fetch(new Request("https://auth.example/health", { headers: { origin: ORIGIN } }), makeEnv());
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true, service: "retailos-auth" });

  const denied = await worker.fetch(new Request("https://auth.example/health", { headers: { origin: "https://attacker.example" } }), makeEnv());
  assert.equal(denied.status, 403);
});

test("invalid employee-code input is rejected before contacting Supabase", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("unexpected upstream request"); };
  try {
    const response = await worker.fetch(loginRequest({ employeeCode: "abc", password: "not-a-password" }), makeEnv());
    assert.equal(response.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("employee code is mapped to a private synthetic identity and a valid session is returned", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    requests.push({ url, init });
    if (url.includes("/auth/v1/token?grant_type=password")) {
      const payload = JSON.parse(init.body);
      assert.match(payload.email, /^staff-[a-f0-9]{64}@auth\.retailos\.invalid$/);
      assert.equal(payload.email.includes("20286233"), false);
      assert.equal(payload.password, "employee-password");
      return Response.json({
        access_token: "access-token",
        refresh_token: "refresh-token",
        expires_in: 3600,
        token_type: "bearer",
        user: { id: USER_ID },
      });
    }
    if (url.includes("/rest/v1/employee_accounts?")) {
      return Response.json([{
        user_id: USER_ID,
        employee_code: "20286233",
        display_name: "Nhân viên kiểm thử",
        department_id: "fmcg",
        role: "staff",
        status: "active",
        must_change_password: true,
      }]);
    }
    throw new Error(`unexpected request: ${url}`);
  };

  try {
    const response = await worker.fetch(loginRequest({ employeeCode: "20286233", password: "employee-password" }), makeEnv());
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.session.access_token, "access-token");
    assert.equal(result.session.refresh_token, "refresh-token");
    assert.equal(result.profile.user_id, USER_ID);
    assert.equal(result.profile.must_change_password, true);
    assert.equal(JSON.stringify(result).includes("@auth.retailos.invalid"), false);
    assert.equal(requests.length, 2);
    assert.equal(requests[0].init.headers.apikey, "sb_publishable_test");
    assert.equal(requests[1].init.headers.apikey, "server-only-test-secret");
    assert.match(response.headers.get("cache-control"), /no-store/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("login fails closed when Cloudflare rate-limit bindings are missing", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("unexpected upstream request"); };
  try {
    const env = makeEnv({ LOGIN_IP_RATE_LIMIT: undefined });
    const response = await worker.fetch(loginRequest({ employeeCode: "20286233", password: "employee-password" }), env);
    assert.equal(response.status, 503);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("suspended accounts receive the same generic login failure and are banned upstream", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes("/auth/v1/token?grant_type=password")) {
      return Response.json({ access_token: "access", refresh_token: "refresh", user: { id: USER_ID } });
    }
    if (url.includes("/rest/v1/employee_accounts?")) {
      return Response.json([{
        user_id: USER_ID, employee_code: "20286233", display_name: "Inactive",
        department_id: "fmcg", role: "staff", status: "suspended", must_change_password: false,
      }]);
    }
    if (url.includes("/auth/v1/admin/users/")) return Response.json({ id: USER_ID });
    throw new Error(`unexpected request: ${url}`);
  };
  try {
    const response = await worker.fetch(loginRequest({ employeeCode: "20286233", password: "employee-password" }), makeEnv());
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Mã nhân viên hoặc mật khẩu không chính xác." });
    assert.equal(calls.some((call) => call.url.includes("/auth/v1/admin/users/") && JSON.parse(call.init.body).ban_duration === "876000h"), true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
