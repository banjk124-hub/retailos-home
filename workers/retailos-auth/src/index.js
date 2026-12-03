const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const STAFF_CODE_PATTERN = /^\d{4,12}$/;
const ROLES = new Set(["owner", "admin", "manager", "staff"]);
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%*-_";

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...headers } });
}

function normalizeCode(value) {
  return typeof value === "string" ? value.trim() : "";
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((item) => item.trim()).filter(Boolean);
  if (origin && !allowed.includes(origin)) return null;
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
    "access-control-allow-headers": "content-type,authorization,x-retailos-bootstrap",
    "access-control-max-age": "86400",
    "vary": "Origin",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  };
}

function getIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

async function authEmail(employeeCode, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(normalizeCode(employeeCode))));
  const hex = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `staff-${hex}@auth.retailos.invalid`;
}

function temporaryPassword() {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length]).join("");
}

async function supabaseRequest(env, path, { method = "GET", body, token, admin = false } = {}) {
  const key = admin ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_PUBLISHABLE_KEY;
  const headers = { apikey: key, "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  else if (admin) headers.authorization = `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`;
  const response = await fetch(`${env.SUPABASE_URL.replace(/\/$/, "")}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
  return { response, data };
}

async function getProfile(env, userId) {
  const query = new URLSearchParams({
    select: "user_id,employee_code,display_name,department_id,role,status,must_change_password",
    user_id: `eq.${userId}`,
    limit: "1",
  });
  const { response, data } = await supabaseRequest(env, `/rest/v1/employee_accounts?${query}`, { admin: true });
  if (!response.ok || !Array.isArray(data)) throw new Error("profile_lookup_failed");
  return data[0] || null;
}

async function recordAudit(env, actorId, targetId, action, details = {}) {
  const { response } = await supabaseRequest(env, "/rest/v1/account_audit_log", {
    method: "POST",
    admin: true,
    body: { actor_user_id: actorId, target_user_id: targetId, action, details },
  });
  if (!response.ok) throw new Error("audit_write_failed");
}

async function createAuthUser(env, employeeCode, password) {
  const email = await authEmail(employeeCode, env.AUTH_IDENTITY_HMAC_SECRET);
  const { response, data } = await supabaseRequest(env, "/auth/v1/admin/users", {
    method: "POST",
    admin: true,
    body: {
      email,
      password,
      email_confirm: true,
      app_metadata: { retailos_account: true },
    },
  });
  if (!response.ok || !data?.id) throw new Error("auth_user_create_failed");
  return data;
}

async function deleteAuthUser(env, userId) {
  await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(userId)}`, { method: "DELETE", admin: true });
}

async function createAccount(env, actorId, payload, role) {
  const employeeCode = normalizeCode(payload.employeeCode);
  const displayName = typeof payload.displayName === "string" ? payload.displayName.trim().replace(/\s+/g, " ") : "";
  const departmentId = typeof payload.departmentId === "string" ? payload.departmentId.trim() : "";
  if (!STAFF_CODE_PATTERN.test(employeeCode) || !displayName || displayName.length > 120 || !departmentId || departmentId.length > 40) {
    return { error: "invalid_account_fields", status: 400 };
  }
  if (!ROLES.has(role)) return { error: "invalid_role", status: 400 };

  const existingQuery = new URLSearchParams({ select: "user_id", employee_code: `eq.${employeeCode}`, limit: "1" });
  const existing = await supabaseRequest(env, `/rest/v1/employee_accounts?${existingQuery}`, { admin: true });
  if (!existing.response.ok) return { error: "account_lookup_failed", status: 500 };
  if (existing.data?.length) return { error: "employee_code_already_exists", status: 409 };

  const password = temporaryPassword();
  let authUser;
  let profileCreated = false;
  try {
    authUser = await createAuthUser(env, employeeCode, password);
    const { response } = await supabaseRequest(env, "/rest/v1/employee_accounts", {
      method: "POST",
      admin: true,
      body: {
        user_id: authUser.id,
        employee_code: employeeCode,
        display_name: displayName,
        department_id: departmentId,
        role,
        status: "active",
        must_change_password: true,
      },
    });
    if (!response.ok) throw new Error("profile_create_failed");
    profileCreated = true;
    await recordAudit(env, actorId, authUser.id, "account.created", { employeeCode, role, departmentId });
    return { account: { userId: authUser.id, employeeCode, displayName, departmentId, role }, temporaryPassword: password };
  } catch {
    if (profileCreated && authUser?.id) {
      await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(authUser.id)}`, {
        method: "DELETE", admin: true,
      });
    }
    if (authUser?.id) await deleteAuthUser(env, authUser.id);
    return { error: "account_provision_failed", status: 500 };
  }
}

async function verifyCaller(env, request, { requireAdmin = false } = {}) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const verified = await supabaseRequest(env, "/auth/v1/user", { token });
  if (!verified.response.ok || !verified.data?.id) return null;
  const profile = await getProfile(env, verified.data.id);
  if (!profile || profile.status !== "active") return null;
  if (requireAdmin && (!["owner", "admin"].includes(profile.role) || profile.must_change_password)) return null;
  return { user: verified.data, profile, token };
}

async function handleLogin(request, env) {
  const ip = getIp(request);
  const body = await request.json().catch(() => null);
  const employeeCode = normalizeCode(body?.employeeCode);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!STAFF_CODE_PATTERN.test(employeeCode) || password.length < 1 || password.length > 128) {
    return json({ error: "Thông tin đăng nhập không hợp lệ." }, 400);
  }
  if (!env.LOGIN_IP_RATE_LIMIT || !env.LOGIN_ACCOUNT_RATE_LIMIT) {
    return json({ error: "Dịch vụ xác thực chưa được cấu hình đầy đủ." }, 503);
  }
  const [byIp, byAccount] = await Promise.all([
    env.LOGIN_IP_RATE_LIMIT.limit({ key: ip }),
    env.LOGIN_ACCOUNT_RATE_LIMIT.limit({ key: employeeCode }),
  ]);
  if (!byIp.success || !byAccount.success) return json({ error: "Bạn thao tác quá nhanh. Vui lòng thử lại sau." }, 429);

  const email = await authEmail(employeeCode, env.AUTH_IDENTITY_HMAC_SECRET);
  const auth = await supabaseRequest(env, "/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  if (!auth.response.ok || !auth.data?.user?.id || !auth.data?.access_token || !auth.data?.refresh_token) {
    return json({ error: "Mã nhân viên hoặc mật khẩu không chính xác." }, 401);
  }

  let profile;
  try { profile = await getProfile(env, auth.data.user.id); }
  catch { return json({ error: "Không thể xác minh tài khoản lúc này." }, 503); }
  if (!profile || profile.status !== "active") {
    await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(auth.data.user.id)}`, {
      method: "PUT", admin: true, body: { ban_duration: "876000h" },
    });
    return json({ error: "Mã nhân viên hoặc mật khẩu không chính xác." }, 401);
  }

  return json({
    session: {
      access_token: auth.data.access_token,
      refresh_token: auth.data.refresh_token,
      expires_in: auth.data.expires_in,
      token_type: auth.data.token_type,
    },
    profile,
  });
}

async function handleBootstrap(request, env) {
  if (!env.AUTH_BOOTSTRAP_SECRET || request.headers.get("X-RetailOS-Bootstrap") !== env.AUTH_BOOTSTRAP_SECRET) {
    return json({ error: "Không được phép khởi tạo tài khoản quản trị." }, 403);
  }
  const owners = await supabaseRequest(env, "/rest/v1/employee_accounts?select=user_id&role=eq.owner&limit=1", { admin: true });
  if (!owners.response.ok) return json({ error: "Không thể kiểm tra trạng thái khởi tạo." }, 503);
  if (owners.data?.length) return json({ error: "Tài khoản Owner đã được khởi tạo." }, 409);

  const body = await request.json().catch(() => null);
  const created = await createAccount(env, null, body || {}, "owner");
  if (created.error) return json({ error: created.error }, created.status);
  return json({ ...created, bootstrapComplete: true }, 201);
}

async function handleAdmin(request, env, url) {
  const caller = await verifyCaller(env, request, { requireAdmin: true });
  if (!caller) return json({ error: "Không có quyền thực hiện thao tác này." }, 403);

  if (request.method === "GET" && url.pathname === "/admin/accounts") {
    const query = new URLSearchParams({
      select: "user_id,employee_code,display_name,department_id,role,status,must_change_password,created_at",
      order: "created_at.desc",
      limit: "200",
    });
    const result = await supabaseRequest(env, `/rest/v1/employee_accounts?${query}`, { admin: true });
    return result.response.ok ? json({ accounts: result.data }) : json({ error: "Không thể tải danh sách tài khoản." }, 503);
  }

  if (request.method === "POST" && url.pathname === "/admin/accounts") {
    const body = await request.json().catch(() => null);
    const role = typeof body?.role === "string" ? body.role : "staff";
    if (caller.profile.role !== "owner" && ["owner", "admin"].includes(role)) {
      return json({ error: "Chỉ Owner mới được cấp vai trò quản trị." }, 403);
    }
    const created = await createAccount(env, caller.user.id, body || {}, role);
    return created.error ? json({ error: created.error }, created.status) : json(created, 201);
  }

  const resetMatch = url.pathname.match(/^\/admin\/accounts\/([0-9a-f-]+)\/reset-password$/i);
  if (request.method === "POST" && resetMatch) {
    const targetId = resetMatch[1];
    const target = await getProfile(env, targetId);
    if (!target) return json({ error: "Không tìm thấy tài khoản." }, 404);
    if (target.role === "owner" && caller.profile.role !== "owner") return json({ error: "Không đủ quyền." }, 403);
    const password = temporaryPassword();
    const updated = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
      method: "PUT", admin: true, body: { password },
    });
    if (!updated.response.ok) return json({ error: "Không thể đặt lại mật khẩu." }, 503);
    const profileUpdate = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, {
      method: "PATCH", admin: true, body: { must_change_password: true, updated_at: new Date().toISOString() },
    });
    if (!profileUpdate.response.ok) return json({ error: "Mật khẩu đã đổi nhưng không cập nhật được trạng thái. Cần kiểm tra quản trị." }, 503);
    await recordAudit(env, caller.user.id, targetId, "account.password_reset");
    return json({ temporaryPassword: password });
  }

  const statusMatch = url.pathname.match(/^\/admin\/accounts\/([0-9a-f-]+)\/suspend$/i);
  if (request.method === "POST" && statusMatch) {
    const targetId = statusMatch[1];
    const target = await getProfile(env, targetId);
    if (!target) return json({ error: "Không tìm thấy tài khoản." }, 404);
    if (target.role === "owner") return json({ error: "Không thể khóa tài khoản Owner bằng thao tác này." }, 403);
    const updated = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, {
      method: "PATCH", admin: true, body: { status: "suspended", updated_at: new Date().toISOString() },
    });
    if (!updated.response.ok) return json({ error: "Không thể khóa tài khoản." }, 503);
    await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
      method: "PUT", admin: true, body: { ban_duration: "876000h" },
    });
    await recordAudit(env, caller.user.id, targetId, "account.suspended");
    return json({ success: true });
  }

  return json({ error: "Không tìm thấy endpoint." }, 404);
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (!cors) return json({ error: "Origin không được phép." }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    const isHealthCheck = request.method === "GET" && url.pathname === "/health";
    if (!isHealthCheck && (
      !env.SUPABASE_URL
      || !env.SUPABASE_PUBLISHABLE_KEY
      || !env.SUPABASE_SERVICE_ROLE_KEY
      || !env.AUTH_IDENTITY_HMAC_SECRET
    )) {
      return json({ error: "Dịch vụ xác thực chưa được cấu hình đầy đủ." }, 503, cors);
    }
    try {
      if (request.method === "GET" && url.pathname === "/health") return json({ ok: true, service: "retailos-auth" }, 200, cors);
      if (request.method === "POST" && url.pathname === "/auth/login") return await handleLogin(request, env).then((response) => withCors(response, cors));
      if (request.method === "POST" && url.pathname === "/auth/bootstrap") return await handleBootstrap(request, env).then((response) => withCors(response, cors));
      if (request.method === "POST" && url.pathname === "/auth/change-password") {
        const caller = await verifyCaller(env, request);
        if (!caller) return json({ error: "Phiên đăng nhập không hợp lệ." }, 401, cors);
        const body = await request.json().catch(() => null);
        const password = typeof body?.password === "string" ? body.password : "";
        if (password.length < 12 || password.length > 128) return json({ error: "Mật khẩu mới phải có ít nhất 12 ký tự." }, 400, cors);
        const changed = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(caller.user.id)}`, {
          method: "PUT", admin: true, body: { password },
        });
        if (!changed.response.ok) return json({ error: "Không thể cập nhật mật khẩu." }, 503, cors);
        const profileUpdate = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(caller.user.id)}`, {
          method: "PATCH", admin: true, body: { must_change_password: false, updated_at: new Date().toISOString() },
        });
        if (!profileUpdate.response.ok) return json({ error: "Đã đổi mật khẩu nhưng chưa thể hoàn tất trạng thái tài khoản." }, 503, cors);
        await recordAudit(env, caller.user.id, caller.user.id, "account.password_changed");
        return json({ success: true }, 200, cors);
      }
      if (url.pathname.startsWith("/admin/")) return await handleAdmin(request, env, url).then((response) => withCors(response, cors));
      return json({ error: "Không tìm thấy endpoint." }, 404, cors);
    } catch (error) {
      return json({ error: "Dịch vụ xác thực tạm thời không khả dụng." }, 500, cors);
    }
  },
};

function withCors(response, cors) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(cors)) headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
