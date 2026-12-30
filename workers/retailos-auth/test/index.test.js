import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN = "https://retailos.example";
const USER_ID = "a9f4b3b0-5e7a-4a4e-a9f5-2e4d9c0a1001";
const TEST_SESSION_ID = "a9f4b3b0-5e7a-4a4e-a9f5-2e4d9c0a1001";
const TEST_HS256_TOKEN = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ session_id: TEST_SESSION_ID })).toString("base64url")}.signature`;

function makeEnv(overrides = {}) {
  return {
    ALLOWED_ORIGINS: ORIGIN,
    SUPABASE_URL: "https://project.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    SUPABASE_SECRET_KEY: "sb_secret_test_server_key",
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

test("readiness is healthy only when all required configuration and bindings exist", async () => {
  const ready = await worker.fetch(new Request("https://auth.example/ready", { headers: { origin: ORIGIN } }), makeEnv());
  assert.equal(ready.status, 200);
  assert.deepEqual(await ready.json(), { ok: true, service: "retailos-auth", ready: true });

  for (const overrides of [
    { LOGIN_IP_RATE_LIMIT: undefined },
    { LOGIN_ACCOUNT_RATE_LIMIT: undefined },
    { SUPABASE_SECRET_KEY: undefined },
    { AUTH_IDENTITY_HMAC_SECRET: "short" },
  ]) {
    const response = await worker.fetch(new Request("https://auth.example/ready", { headers: { origin: ORIGIN } }), makeEnv(overrides));
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.ok, false);
    assert.ok(Array.isArray(body.missing));
    assert.equal(JSON.stringify(body).includes("test-hmac-secret"), false);
  }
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
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    requests.push({ url, init });
    if (url.includes("/auth/v1/token?grant_type=password")) {
      const payload = JSON.parse(init.body);
      assert.match(payload.email, /^staff-v1-[a-f0-9]{64}@auth\.retailos\.invalid$/);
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
        role: "employee", position_code: "staff", employment_type: "full_time",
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
    assert.equal(requests[1].init.headers.apikey, "sb_secret_test_server_key");
    assert.equal(requests[1].init.headers.authorization, undefined);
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
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.includes("/auth/v1/token?grant_type=password")) {
      return Response.json({ access_token: "access", refresh_token: "refresh", user: { id: USER_ID } });
    }
    if (url.includes("/rest/v1/employee_accounts?")) {
      return Response.json([{
        user_id: USER_ID, employee_code: "20286233", display_name: "Inactive",
        department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "suspended", must_change_password: false,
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


test("bootstrap creates the first Owner and returns a one-time temporary password", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.includes("/rest/v1/employee_accounts?select=user_id&role=eq.owner")) return Response.json([]);
    if (url.includes("/rest/v1/employee_accounts?select=user_id&employee_code=eq.20286233")) return Response.json([]);
    if (url.endsWith("/auth/v1/admin/users") && init.method === "POST") return Response.json({ id: USER_ID });
    if (url.endsWith("/rest/v1/employee_accounts") && init.method === "POST") return new Response(null, { status: 201 });
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error(`unexpected request: ${url} ${init.method}`);
  };
  try {
    const request = new Request("https://auth.example/auth/bootstrap", {
      method: "POST",
      headers: {
        origin: ORIGIN,
        "content-type": "application/json",
        "x-retailos-bootstrap": "bootstrap-secret",
      },
      body: JSON.stringify({ employeeCode: "20286233", displayName: "Owner", departmentId: "fmcg" }),
    });
    const response = await worker.fetch(request, makeEnv({ AUTH_BOOTSTRAP_SECRET: "bootstrap-secret" }));
    assert.equal(response.status, 201);
    const result = await response.json();
    assert.equal(result.bootstrapComplete, true);
    assert.equal(result.account.role, "owner");
    assert.equal(result.temporaryPassword.length, 20);
    assert.match(result.temporaryPassword, /[a-z]/);
    assert.match(result.temporaryPassword, /[A-Z]/);
    assert.match(result.temporaryPassword, /[0-9]/);
    assert.match(result.temporaryPassword, /[!@$%*_-]/);
    const createProfile = calls.find((call) => call.url.endsWith("/rest/v1/employee_accounts") && call.init.method === "POST");
    const profile = JSON.parse(createProfile.init.body);
    assert.equal(profile.must_change_password, true);
    assert.equal(profile.created_by, null);
    assert.equal(profile.role, "owner");
    const createAuth = calls.find((call) => call.url.endsWith("/auth/v1/admin/users"));
    assert.equal(createAuth.init.headers.apikey, "sb_secret_test_server_key");
    assert.equal(createAuth.init.headers.authorization, undefined);
    assert.equal(JSON.parse(createAuth.init.body).email_confirm, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("the designated Owner can provision an employee with an organizational position", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const ownerId = "c8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1003";
  const adminId = "d8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1004";
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${ownerId}`)) {
      return Response.json([{
        user_id: ownerId, employee_code: "20286233", display_name: "Trương Dương",
        department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
      }]);
    }
    if (url.includes("/rest/v1/employee_accounts?select=user_id&employee_code=eq.90000001")) return Response.json([]);
    if (url.endsWith("/auth/v1/admin/users") && init.method === "POST") return Response.json({ id: adminId });
    if (url.endsWith("/rest/v1/employee_accounts") && init.method === "POST") return new Response(null, { status: 201 });
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error(`unexpected request: ${url} ${init.method}`);
  };
  try {
    const request = new Request("https://auth.example/admin/accounts", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ employeeCode: "90000001", displayName: "Nhân viên TL QA", departmentId: "fmcg", positionCode: "tl" }),
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 201);
    const result = await response.json();
    assert.equal(result.account.role, "employee");
    assert.equal(result.account.positionCode, "tl");
    assert.equal(result.account.employeeCode, "90000001");
    const profileCreate = calls.find((call) => call.url.endsWith("/rest/v1/employee_accounts") && call.init.method === "POST");
    assert.equal(JSON.parse(profileCreate.init.body).role, "employee");
    assert.equal(JSON.parse(profileCreate.init.body).position_code, "tl");
    assert.equal(JSON.parse(profileCreate.init.body).created_by, ownerId);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("Owner can provision a Staff account but never receives a real email identity", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const adminId = "b8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1002";
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: adminId });
    if (url.includes(`/rest/v1/employee_accounts?select= user_id`)) return Response.json([]);
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${adminId}`)) {
      return Response.json([{
        user_id: adminId, employee_code: "20000001", display_name: "Owner",
        department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
      }]);
    }
    if (url.includes("/rest/v1/employee_accounts?select=user_id&employee_code=eq.20286233")) return Response.json([]);
    if (url.endsWith("/auth/v1/admin/users") && init.method === "POST") return Response.json({ id: USER_ID });
    if (url.endsWith("/rest/v1/employee_accounts") && init.method === "POST") return new Response(null, { status: 201 });
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error(`unexpected request: ${url} ${init.method}`);
  };
  try {
    const request = new Request("https://auth.example/admin/accounts", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ employeeCode: "20286233", displayName: "Nhân viên mới", departmentId: "fmcg", positionCode: "staff", employmentType: "full_time" }),
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 201);
    const result = await response.json();
    assert.equal(result.account.employeeCode, "20286233");
    assert.equal(result.account.role, "employee");
    assert.equal(result.account.positionCode, "staff");
    assert.equal(result.temporaryPassword.length, 20);
    const authCreate = calls.find((call) => call.url.endsWith("/auth/v1/admin/users"));
    const payload = JSON.parse(authCreate.init.body);
    assert.match(payload.email, /^staff-v1-[a-f0-9]{64}@auth\.retailos\.invalid$/);
    assert.equal(payload.email.includes("20286233"), false);
    const profileCreate = calls.find((call) => call.url.endsWith("/rest/v1/employee_accounts") && call.init.method === "POST");
    assert.equal(JSON.parse(profileCreate.init.body).created_by, adminId);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Owner cannot create a second Owner through account management", async () => {
  const originalFetch = globalThis.fetch;
  const ownerId = "c8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1003";
  let authUserCreated = false;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${ownerId}`)) {
      return Response.json([{
        user_id: ownerId, employee_code: "20286233", display_name: "Trương Dương",
        department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
      }]);
    }
    if (url.endsWith("/auth/v1/admin/users")) authUserCreated = true;
    throw new Error(`unexpected request: ${url}`);
  };
  try {
    const request = new Request("https://auth.example/admin/accounts", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ employeeCode: "90000004", displayName: "Owner thứ hai", departmentId: "fmcg", role: "owner" }),
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 400);
    assert.equal(authUserCreated, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("non-Owner employee cannot provision accounts", async () => {
  const originalFetch = globalThis.fetch;
  const adminId = "b8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1002";
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: adminId });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${adminId}`)) {
      return Response.json([{
        user_id: adminId, employee_code: "90000001", display_name: "Nhân viên Admin QA",
        department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "active", must_change_password: false,
      }]);
    }
    if (url.includes("/rest/v1/employee_accounts?select=user_id&employee_code=eq.90000002")) return Response.json([]);
    if (url.endsWith("/auth/v1/admin/users") && init.method === "POST") return Response.json({ id: USER_ID });
    if (url.endsWith("/rest/v1/employee_accounts") && init.method === "POST") return new Response(null, { status: 201 });
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error(`unexpected request: ${url} ${init.method}`);
  };
  try {
    const request = new Request("https://auth.example/admin/accounts", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ employeeCode: "90000002", displayName: "Nhân viên Quản lý QA", departmentId: "fmcg", positionCode: "dsm" }),
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 403);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("admin cannot grant another administrator or Owner role", async () => {
  const originalFetch = globalThis.fetch;
  const adminId = "b8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1002";
  for (const role of ["admin", "owner"]) {
    let authUserCreated = false;
    globalThis.fetch = async (input, init = {}) => {
      const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
      if (url.endsWith("/auth/v1/user")) return Response.json({ id: adminId });
      if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${adminId}`)) {
        return Response.json([{
          user_id: adminId, employee_code: "90000001", display_name: "Nhân viên Admin QA",
          department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "active", must_change_password: false,
        }]);
      }
      if (url.endsWith("/auth/v1/admin/users")) authUserCreated = true;
      throw new Error(`unexpected request: ${url}`);
    };
    try {
      const request = new Request("https://auth.example/admin/accounts", {
        method: "POST",
        headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json" },
        body: JSON.stringify({ employeeCode: role === "admin" ? "90000002" : "90000003", displayName: "Tài khoản bị từ chối", departmentId: "fmcg", role }),
      });
      const response = await worker.fetch(request, makeEnv());
      assert.equal(response.status, 403, `Admin must not provision role ${role}`);
      assert.equal(authUserCreated, false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
});

test("Admin cannot reset, suspend or activate the Owner account", async () => {
  const originalFetch = globalThis.fetch;
  const adminId = "b8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1002";
  const ownerId = "c8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1003";
  for (const action of ["reset-password", "suspend", "activate"]) {
    let mutationCalled = false;
    globalThis.fetch = async (input, init = {}) => {
      const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
      if (url.endsWith("/auth/v1/user")) return Response.json({ id: adminId });
      if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${adminId}`)) {
        return Response.json([{
          user_id: adminId, employee_code: "90000001", display_name: "Nhân viên Admin QA",
          department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "active", must_change_password: false,
        }]);
      }
      if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${ownerId}`)) {
        return Response.json([{
          user_id: ownerId, employee_code: "20286233", display_name: "Trương Dương",
          department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
        }]);
      }
      if (init.method === "PATCH" || init.method === "PUT" || url.endsWith("/auth/v1/admin/users")) mutationCalled = true;
      throw new Error(`unexpected request: ${url} ${init.method}`);
    };
    try {
      const request = new Request(`https://auth.example/admin/accounts/${ownerId}/${action}`, {
        method: "POST",
        headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}` },
      });
      const response = await worker.fetch(request, makeEnv());
      assert.equal(response.status, 403, `Admin must not perform ${action} on Owner`);
      assert.equal(mutationCalled, false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
});



test("password policy accepts the 8-character minimum only when all required character classes exist", async () => {
  const originalFetch = globalThis.fetch;
  const rejected = ["12345678", "abcdefgh", "ABCDEFGH", "Abcdefg1", "Abcdef1", "Abcdefgh1"];
  for (const password of rejected) {
    const calls = [];
    globalThis.fetch = async (input) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
      if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
        user_id: USER_ID, employee_code: "20286233", display_name: "Employee",
        department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time",
        status: "active", must_change_password: true,
      }]);
      if (url.endsWith("/rest/v1/rpc/retailos_is_password_change_session_live")) return Response.json(true);
      throw new Error("password validation must reject before credential verification");
    };
    const response = await worker.fetch(new Request("https://auth.example/auth/change-password", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ currentPassword: "temporary", password }),
    }), makeEnv());
    assert.equal(response.status, 400, password);
    assert.equal(calls.some((url) => url.includes("/auth/v1/token?grant_type=password")), false);
  }
  globalThis.fetch = originalFetch;
});

test("password change rejects the current password before global sign-out", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: USER_ID, employee_code: "20286233", display_name: "Employee",
      department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time",
      status: "active", must_change_password: true,
    }]);
    if (url.endsWith("/rest/v1/rpc/retailos_is_password_change_session_live")) return Response.json(true);
    throw new Error("same-password request must stop before upstream credential verification");
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/auth/change-password", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ currentPassword: "Aa1@bcde", password: "Aa1@bcde" }),
    }), makeEnv());
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "Mật khẩu mới phải khác mật khẩu hiện tại." });
    assert.equal(calls.some((url) => url.includes("/auth/v1/logout")), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("revoked sessions cannot call Owner-only Worker endpoints with an otherwise valid JWT", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const ownerId = "c8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1003";
  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: ownerId, employee_code: "20286233", display_name: "Owner",
      department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
      credential_updated_at: "2026-12-03T14:00:00.000Z",
    }]);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(false);
    throw new Error("revoked session must be rejected before privileged data access");
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/admin/accounts/revision", {
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}` },
    }), makeEnv());
    assert.equal(response.status, 403);
    assert.equal(calls.some((url) => url.endsWith("/rest/v1/rpc/retailos_is_session_live")), true);
    assert.equal(calls.some((url) => url.includes("/rest/v1/account_directory_revision")), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("password change refuses a wrong current credential", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_password_change_session_live")) return Response.json(true);
    urls.push(url);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: USER_ID, employee_code: "20286233", display_name: "Staff",
      department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "active", must_change_password: true,
    }]);
    if (url.includes("/auth/v1/token?grant_type=password")) return new Response("{}", { status: 400 });
    throw new Error("unexpected upstream request");
  };
  try {
    const request = new Request("https://auth.example/auth/change-password", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN, "content-type": "application/json", "cf-connecting-ip": "192.0.2.10" },
      body: JSON.stringify({ currentPassword: "bad", password: "new-password-123456" }),
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 400);
    assert.equal(urls.some((url) => url.includes("/auth/v1/logout")), false);
    assert.equal(urls.some((url) => url.includes("/auth/v1/admin/users/")), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("Owner reactivates a suspended employee and rotates the credential epoch", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const ownerId = "c8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1003";
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${ownerId}`)) {
      return Response.json([{
        user_id: ownerId, employee_code: "20000001", display_name: "Owner",
        department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
      }]);
    }
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${USER_ID}`)) {
      return Response.json([{
        user_id: USER_ID, employee_code: "20286233", display_name: "Staff",
        department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "suspended", must_change_password: false,
      }]);
    }
    if (url.includes("/rest/v1/employee_accounts?user_id=eq.") && init.method === "PATCH") {
      const patch = JSON.parse(init.body);
      assert.equal(patch.status, "active");
      assert.ok(patch.credential_updated_at);
      return new Response(null, { status: 204 });
    }
    if (url.endsWith(`/auth/v1/admin/users/${USER_ID}`) && init.method === "PUT") {
      assert.equal(JSON.parse(init.body).ban_duration, "none");
      return Response.json({ id: USER_ID });
    }
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error(`unexpected request: ${url} ${init.method}`);
  };
  try {
    const request = new Request(`https://auth.example/admin/accounts/${USER_ID}/activate`, {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN },
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.equal(calls.some((call) => call.url.endsWith("/rest/v1/account_audit_log")), true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Admin cannot reactivate another Admin account", async () => {
  const originalFetch = globalThis.fetch;
  const adminId = "b8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1002";
  let mutationCalled = false;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: adminId });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${adminId}`)) {
      return Response.json([{
        user_id: adminId, employee_code: "20000001", display_name: "Admin",
        department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "active", must_change_password: false,
      }]);
    }
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${USER_ID}`)) {
      return Response.json([{
        user_id: USER_ID, employee_code: "20000002", display_name: "Other Admin",
        department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "suspended", must_change_password: false,
      }]);
    }
    if (init.method === "PATCH" || url.includes("/auth/v1/admin/users/")) mutationCalled = true;
    throw new Error(`unexpected request: ${url}`);
  };
  try {
    const request = new Request(`https://auth.example/admin/accounts/${USER_ID}/activate`, {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}` },
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 403);
    assert.equal(mutationCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("current employee endpoint returns only the verified caller profile", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: USER_ID, employee_code: "20286233", display_name: "Staff",
      department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "active", must_change_password: false,
      credential_updated_at: "2026-12-03T14:00:00Z",
    }]);
    throw new Error(`unexpected request: ${url}`);
  };
  try {
    const request = new Request("https://auth.example/auth/me", {
      method: "GET",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN },
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.profile.user_id, USER_ID);
    assert.equal(result.profile.employee_code, "20286233");
    assert.equal(result.profile.role, "employee");
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("forced-password-change employees remain blocked from the operational current-user endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: USER_ID, employee_code: "20286233", display_name: "Staff",
      department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time",
      status: "active", must_change_password: true,
    }]);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(false);
    throw new Error(`unexpected request: ${url}`);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/auth/me", {
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}` },
    }), makeEnv());
    assert.equal(response.status, 401);
    assert.equal(calls.some((url) => url.endsWith("/rest/v1/rpc/retailos_is_session_live")), true);
    assert.equal(calls.some((url) => url.endsWith("/rest/v1/rpc/retailos_is_password_change_session_live")), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("first-use password change verifies the temporary password and rotates the session epoch", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("/rest/v1/rpc/retailos_is_password_change_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: USER_ID, employee_code: "20286233", display_name: "Staff",
      department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "full_time", status: "active", must_change_password: true,
      credential_updated_at: "2026-12-03T14:00:00.000Z",
    }]);
    if (url.includes("/auth/v1/token?grant_type=password")) {
      const payload = JSON.parse(init.body);
      assert.equal(payload.password, "temporary-password");
      assert.match(payload.email, /^staff-v1-[a-f0-9]{64}@auth\.retailos\.invalid$/);
      return Response.json({ access_token: "verified-access", refresh_token: "verified-refresh", user: { id: USER_ID } });
    }
    if (url.includes("/auth/v1/logout?scope=global")) {
      assert.equal(init.headers.authorization, "Bearer verified-access");
      return new Response(null, { status: 204 });
    }
    if (url.endsWith(`/auth/v1/admin/users/${USER_ID}`) && init.method === "PUT") {
      assert.equal(JSON.parse(init.body).password, "Aa1@bcde");
      return Response.json({ id: USER_ID });
    }
    if (url.includes("/rest/v1/employee_accounts?user_id=eq.") && init.method === "PATCH") {
      const patch = JSON.parse(init.body);
      assert.equal(patch.must_change_password, false);
      assert.ok(patch.credential_updated_at);
      return new Response(null, { status: 204 });
    }
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error(`unexpected request: ${url} ${init.method}`);
  };

  try {
    const request = new Request("https://auth.example/auth/change-password", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}`, "content-type": "application/json", "cf-connecting-ip": "192.0.2.10" },
      body: JSON.stringify({
        currentPassword: "temporary-password",
        password: "Aa1@bcde",
      }),
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, reauthenticate: true });
    assert.equal(calls.some((call) => call.url.includes("/auth/v1/logout?scope=global")), true);
    assert.equal(calls.some((call) => call.url.endsWith("/rest/v1/rpc/retailos_is_password_change_session_live")), true);
    assert.equal(calls.some((call) => call.url.endsWith("/rest/v1/rpc/retailos_is_session_live")), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("asymmetric Supabase JWT is verified locally through JWKS without calling Auth user endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const asymmetricUserId = "f4a4b3b0-5e7a-4a4e-a9f5-2e4d9c0a1999";
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  jwk.kid = "retailos-test-key";
  jwk.alg = "ES256";
  jwk.use = "sig";
  const encode = (value) => btoa(typeof value === "string" ? value : JSON.stringify(value))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const header = encode({ alg: "ES256", typ: "JWT", kid: jwk.kid });
  const payload = encode({
    iss: "https://project.supabase.co/auth/v1",
    aud: "authenticated",
    sub: asymmetricUserId,
    role: "authenticated",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300,
    nbf: Math.floor(Date.now() / 1000) - 5,
    session_id: TEST_SESSION_ID,
  });
  const signingInput = header + "." + payload;
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, new TextEncoder().encode(signingInput));
  const token = signingInput + "." + btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  let authUserCalls = 0;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/.well-known/jwks.json")) return Response.json({ keys: [jwk] });
    if (url.endsWith("/auth/v1/user")) { authUserCalls += 1; return Response.json({ id: USER_ID }); }
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: asymmetricUserId, employee_code: "20286233", display_name: "Employee",
      department_id: "pg", role: "employee", position_code: "staff", employment_type: "part_time",
      status: "active", must_change_password: false, credential_updated_at: new Date().toISOString(),
    }]);
    throw new Error("unexpected request: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/auth/me", {
      headers: { origin: ORIGIN, authorization: "Bearer " + token },
    }), makeEnv());
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.profile.department_id, "pg");
    assert.equal(authUserCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Owner can transfer and promote an employee with an auditable profile patch", async () => {
  const originalFetch = globalThis.fetch;
  const ownerId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1011";
  const targetId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1012";
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("user_id=eq." + ownerId)) return Response.json([{
      user_id: ownerId, employee_code: "20286233", display_name: "Owner",
      department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
    }]);
    if (url.includes("user_id=eq." + targetId)) return Response.json([{
      user_id: targetId, employee_code: "90000010", display_name: "Nhân viên",
      department_id: "fmcg", role: "employee", position_code: "staff", employment_type: "part_time",
      status: "active", must_change_password: false,
    }]);
    if (url.includes("/rest/v1/employee_accounts?user_id=eq.") && init.method === "PATCH") return new Response(null, { status: 204 });
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error("unexpected request: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/admin/accounts/" + targetId, {
      method: "PATCH",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ displayName: "Nhân viên mới", departmentId: "pg", positionCode: "tl", employmentType: null }),
    }), makeEnv());
    assert.equal(response.status, 200);
    const patch = calls.find((call) => call.url.includes("/rest/v1/employee_accounts?user_id=eq.") && call.init.method === "PATCH");
    assert.deepEqual(JSON.parse(patch.init.body).department_id, "pg");
    assert.equal(JSON.parse(patch.init.body).position_code, "tl");
    assert.equal(JSON.parse(patch.init.body).employment_type, null);
    assert.equal(calls.some((call) => call.url.endsWith("/rest/v1/account_audit_log")), true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Owner can permanently delete a non-Owner Auth identity with a retained audit snapshot", async () => {
  const originalFetch = globalThis.fetch;
  const ownerId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1021";
  const targetId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1022";
  const auditBodies = [];
  let authDeleted = false;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("user_id=eq." + ownerId)) return Response.json([{
      user_id: ownerId, employee_code: "20286233", display_name: "Owner",
      department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
    }]);
    if (url.includes("user_id=eq." + targetId)) return Response.json([{
      user_id: targetId, employee_code: "90000011", display_name: "Xóa tài khoản",
      department_id: "pg", role: "employee", position_code: "staff", employment_type: "part_time",
      status: "suspended", must_change_password: false,
    }]);
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") {
      auditBodies.push(JSON.parse(init.body));
      return new Response(null, { status: 201 });
    }
    if (url.endsWith("/auth/v1/admin/users/" + targetId) && init.method === "DELETE") {
      authDeleted = true;
      return new Response(null, { status: 204 });
    }
    throw new Error("unexpected request: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/admin/accounts/" + targetId, {
      method: "DELETE",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN },
    }), makeEnv());
    assert.equal(response.status, 200);
    assert.equal(authDeleted, true);
    assert.equal(auditBodies.length, 2);
    assert.equal(auditBodies[0].action, "account.delete_requested");
    assert.equal(auditBodies[1].action, "account.deleted");
    assert.equal(auditBodies[1].target_user_id, null);
    assert.equal(auditBodies[1].details.deletedUserId, targetId);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("asymmetric RS256 Supabase JWT accepts an authenticated audience array and verifies locally", async () => {
  const originalFetch = globalThis.fetch;
  const asymmetricUserId = "f4a4b3b0-5e7a-4a4e-a9f5-2e4d9c0a1998";
  const pair = await crypto.subtle.generateKey({
    name: "RSASSA-PKCS1-v1_5",
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: "SHA-256",
  }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  jwk.kid = "retailos-rs256-test-key";
  // alg is optional in JWK; this fixture exercises the unknown-kid refresh path.
  jwk.use = "sig";
  const encode = (value) => btoa(typeof value === "string" ? value : JSON.stringify(value))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const now = Math.floor(Date.now() / 1000);
  const header = encode({ alg: "RS256", typ: "JWT", kid: jwk.kid });
  const payload = encode({
    iss: "https://rs256-project.supabase.co/auth/v1",
    aud: ["authenticated"],
    role: "authenticated",
    sub: asymmetricUserId,
    session_id: TEST_SESSION_ID,
    iat: now,
    exp: now + 300,
  });
  const signingInput = header + "." + payload;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(signingInput));
  const token = signingInput + "." + btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  let authUserCalls = 0;
  let jwksCalls = 0;
  let refreshUrl = "";
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.includes("/.well-known/jwks.json")) {
      jwksCalls += 1;
      if (jwksCalls === 2) refreshUrl = url;
      return Response.json({ keys: jwksCalls === 1 ? [] : [jwk] });
    }
    if (url.endsWith("/auth/v1/user")) { authUserCalls += 1; return Response.json({ id: USER_ID }); }
    if (url.includes("/rest/v1/employee_accounts?select=")) return Response.json([{
      user_id: asymmetricUserId, employee_code: "20286234", display_name: "Employee RS256",
      department_id: "pg", role: "employee", position_code: "staff", employment_type: "part_time",
      status: "active", must_change_password: false, credential_updated_at: new Date().toISOString(),
    }]);
    throw new Error("unexpected request: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/auth/me", {
      headers: { origin: ORIGIN, authorization: "Bearer " + token },
    }), makeEnv({ SUPABASE_URL: "https://rs256-project.supabase.co" }));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.profile.employee_code, "20286234");
    assert.equal(authUserCalls, 0);
    assert.equal(jwksCalls, 2, "unknown kid must trigger exactly one JWKS refresh");
    assert.match(refreshUrl, /\?refresh=/, "refresh must bypass a stale discovery cache");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("asymmetric JWT rejects non-authenticated roles before profile lookup", async () => {
  const originalFetch = globalThis.fetch;
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  jwk.kid = "retailos-invalid-role-key";
  jwk.alg = "ES256";
  jwk.use = "sig";
  const encode = (value) => btoa(JSON.stringify(value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const now = Math.floor(Date.now() / 1000);
  const header = encode({ alg: "ES256", typ: "JWT", kid: jwk.kid });
  const payload = encode({
    iss: "https://project.supabase.co/auth/v1",
    aud: "authenticated",
    role: "service_role",
    sub: USER_ID,
    iat: now,
    exp: now + 300,
  });
  const signingInput = header + "." + payload;
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, new TextEncoder().encode(signingInput));
  const token = signingInput + "." + btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  let profileLookups = 0;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/.well-known/jwks.json")) return Response.json({ keys: [jwk] });
    if (url.includes("/rest/v1/employee_accounts?select=")) { profileLookups += 1; return Response.json([]); }
    throw new Error("unexpected request: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/auth/me", {
      headers: { origin: ORIGIN, authorization: "Bearer " + token },
    }), makeEnv());
    assert.equal(response.status, 401);
    assert.equal(profileLookups, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("Owner cannot create or leave a Staff account without an explicit employment type", async () => {
  const originalFetch = globalThis.fetch;
  const ownerId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1031";
  const targetId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1032";
  let authUserCreated = false;
  let profilePatched = false;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes("user_id=eq." + ownerId)) {
      return Response.json([{
        user_id: ownerId, employee_code: "20286233", display_name: "Owner",
        department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
      }]);
    }
    if (url.includes("user_id=eq." + targetId)) return Response.json([{
      user_id: targetId, employee_code: "90000012", display_name: "Legacy Staff",
      department_id: "fmcg", role: "employee", position_code: "staff", employment_type: null,
      status: "active", must_change_password: false,
    }]);
    if (url.endsWith("/auth/v1/admin/users") && init.method === "POST") authUserCreated = true;
    if (url.includes("/rest/v1/employee_accounts?user_id=eq.") && init.method === "PATCH") profilePatched = true;
    throw new Error("unexpected request: " + url);
  };
  try {
    const createResponse = await worker.fetch(new Request("https://auth.example/admin/accounts", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ employeeCode: "90000013", displayName: "Staff chưa phân loại", departmentId: "fmcg", positionCode: "staff" }),
    }), makeEnv());
    assert.equal(createResponse.status, 400);
    assert.equal(authUserCreated, false);

    const updateResponse = await worker.fetch(new Request("https://auth.example/admin/accounts/" + targetId, {
      method: "PATCH",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ displayName: "Legacy Staff", departmentId: "fmcg", positionCode: "staff", employmentType: null }),
    }), makeEnv());
    assert.equal(updateResponse.status, 400);
    assert.equal(profilePatched, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Owner account-directory revision endpoint is authenticated and returns the compact server revision", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${USER_ID}`)) {
      return Response.json([{
        user_id: USER_ID, employee_code: "20286233", display_name: "Owner",
        department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
      }]);
    }
    if (url.includes("/rest/v1/account_directory_revision?")) {
      return Response.json([{ revision: 17 }]);
    }
    throw new Error(`unexpected request: ${url} ${init.method}`);
  };
  try {
    const request = new Request("https://auth.example/admin/accounts/revision", {
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}` },
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { revision: "17" });
    assert.equal(calls.filter((url) => url.includes("/rest/v1/account_directory_revision?")).length, 1);
    assert.match(response.headers.get("cache-control"), /no-store/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("non-owner cannot read account-directory revision", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("/rest/v1/employee_accounts?select=") && url.includes(`user_id=eq.${USER_ID}`)) {
      return Response.json([{
        user_id: USER_ID, employee_code: "90000003", display_name: "Staff",
        department_id: "fmcg", role: "employee", status: "active", must_change_password: false,
      }]);
    }
    throw new Error(`unexpected request: ${url}`);
  };
  try {
    const request = new Request("https://auth.example/admin/accounts/revision", {
      headers: { origin: ORIGIN, authorization: `Bearer ${TEST_HS256_TOKEN}` },
    });
    const response = await worker.fetch(request, makeEnv());
    assert.equal(response.status, 403);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("Owner batch account endpoint creates and updates rows independently in one request", async () => {
  const originalFetch = globalThis.fetch;
  const ownerId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1051";
  const targetId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1052";
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("user_id=eq." + ownerId)) return Response.json([{
      user_id: ownerId, employee_code: "20286233", display_name: "Owner",
      department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
    }]);
    if (url.includes("employee_code=eq.90000031")) return Response.json([{
      user_id: targetId, role: "employee", display_name: "Old name", department_id: "fmcg",
      position_code: "staff", employment_type: "part_time",
    }]);
    if (url.includes("employee_code=eq.90000032")) return Response.json([]);
    if (url.endsWith("/auth/v1/admin/users") && init.method === "POST") {
      const payload = JSON.parse(init.body);
      assert.match(payload.email, /^staff-v1-[a-f0-9]{64}@/);
      assert.equal(payload.email.endsWith("@auth.retailos.invalid"), true);
      return Response.json({ id: "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1053" }, { status: 201 });
    }
    if (url.endsWith("/rest/v1/employee_accounts") && init.method === "POST") return new Response(null, { status: 201 });
    if (url.includes("/rest/v1/employee_accounts?user_id=eq." + targetId) && init.method === "PATCH") return new Response(null, { status: 204 });
    if (url.includes("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error("unexpected request: " + url + " " + init.method);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/admin/accounts/batch", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ items: [
        { action: "update", employeeCode: "90000031", displayName: "Updated name", departmentId: "pg", positionCode: "tl", employmentType: null },
        { action: "create", employeeCode: "90000032", displayName: "New Staff", departmentId: "pg", positionCode: "staff", employmentType: "full_time" },
      ] }),
    }), makeEnv());
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.summary, { total: 2, created: 1, updated: 1, suspended: 0, activated: 0, failed: 0 });
    assert.equal(result.results[0].status, "updated");
    assert.equal(result.results[1].status, "created");
    assert.equal(typeof result.results[1].temporaryPassword, "string");
    assert.equal(calls.filter((call) => call.url.includes("/rest/v1/account_audit_log")).length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("batch account endpoint rejects more than 50 rows before processing", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.includes("user_id=eq." + USER_ID)) return Response.json([{
      user_id: USER_ID, employee_code: "20286233", display_name: "Owner",
      department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
    }]);
    throw new Error("unexpected upstream call: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/admin/accounts/batch", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ items: Array.from({ length: 51 }, () => ({})) }),
    }), makeEnv());
    assert.equal(response.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("Owner batch account lifecycle supports suspend and activate with session epoch updates", async () => {
  const originalFetch = globalThis.fetch;
  const ownerId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1061";
  const activeId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1062";
  const suspendedId = "a8f9b3b0-5e7a-4a4e-a9f5-2e4d9c0a1063";
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(true);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ownerId });
    if (url.includes("user_id=eq." + ownerId)) return Response.json([{
      user_id: ownerId, employee_code: "20286233", display_name: "Owner",
      department_id: "fmcg", role: "owner", status: "active", must_change_password: false,
    }]);
    if (url.includes("employee_code=eq.90000041")) return Response.json([{
      user_id: activeId, role: "employee", status: "active", display_name: "Active",
    }]);
    if (url.includes("employee_code=eq.90000042")) return Response.json([{
      user_id: suspendedId, role: "employee", status: "suspended", display_name: "Suspended",
    }]);
    if (url.includes("/rest/v1/employee_accounts?user_id=eq.") && init.method === "PATCH") return new Response(null, { status: 204 });
    if (url.includes("/auth/v1/admin/users/") && init.method === "PUT") return Response.json({ id: url.split("/").pop() });
    if (url.endsWith("/rest/v1/account_audit_log") && init.method === "POST") return new Response(null, { status: 201 });
    throw new Error("unexpected request: " + url + " " + init.method);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/admin/accounts/batch", {
      method: "POST",
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN, "content-type": "application/json" },
      body: JSON.stringify({ items: [
        { action: "suspend", employeeCode: "90000041" },
        { action: "activate", employeeCode: "90000042" },
      ] }),
    }), makeEnv());
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.summary, { total: 2, created: 0, updated: 0, suspended: 1, activated: 1, failed: 0 });
    assert.equal(result.results[0].status, "suspended");
    assert.equal(result.results[1].status, "activated");
    assert.equal(calls.filter((call) => call.url.endsWith("/rest/v1/account_audit_log")).length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("internal session verification uses the live-session RPC without reading an employee profile", async () => {
  const originalFetch = globalThis.fetch;
  let sessionChecks = 0;
  let profileReads = 0;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) {
      sessionChecks += 1;
      return Response.json(true);
    }
    if (url.includes("/rest/v1/employee_accounts?select=")) {
      profileReads += 1;
      throw new Error("session-only verification must not fetch the employee profile");
    }
    throw new Error("unexpected request: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/auth/verify", {
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN },
    }), makeEnv());
    assert.equal(response.status, 204);
    assert.equal(await response.text(), "");
    assert.equal(sessionChecks, 1);
    assert.equal(profileReads, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("internal session verification rejects revoked or password-change-required sessions", async () => {
  const originalFetch = globalThis.fetch;
  let profileReads = 0;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: USER_ID });
    if (url.endsWith("/rest/v1/rpc/retailos_is_session_live")) return Response.json(false);
    if (url.includes("/rest/v1/employee_accounts?select=")) {
      profileReads += 1;
      throw new Error("session-only verification must not fetch the employee profile");
    }
    throw new Error("unexpected request: " + url);
  };
  try {
    const response = await worker.fetch(new Request("https://auth.example/auth/verify", {
      headers: { origin: ORIGIN, authorization: "Bearer " + TEST_HS256_TOKEN },
    }), makeEnv());
    assert.equal(response.status, 401);
    assert.equal(profileReads, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
