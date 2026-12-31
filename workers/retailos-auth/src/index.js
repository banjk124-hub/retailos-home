const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const STAFF_CODE_PATTERN = /^\d{4,12}$/;
const ROLES = new Set(["owner", "employee"]);
const POSITIONS = new Set(["sm", "dsm", "tl", "hs", "staff"]);
const EMPLOYMENT_TYPES = new Set(["full_time", "part_time"]);
const PROFILE_CACHE_TTL_MS = 5_000;
const profileCache = new Map();
function invalidateProfileCache(userId) { profileCache.delete(userId); }
const DEPARTMENT_IDS = new Set(["fmcg", "fresh", "softline", "homeline", "warehouse", "pg"]);
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%*-_";
const PASSWORD_SPECIAL_CHARACTERS = "!@$%*_-";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidEmployeePassword(password) {
  return typeof password === "string"
    && password.length >= 8
    && password.length <= 128
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /[0-9]/.test(password)
    && [...password].some((character) => PASSWORD_SPECIAL_CHARACTERS.includes(character));
}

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
  const headers = {
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type,authorization,x-retailos-bootstrap",
    "access-control-max-age": "86400",
    "vary": "Origin",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  };
  if (origin) headers["access-control-allow-origin"] = origin;
  return headers;
}

function getIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

function readinessMissing(env) {
  const missing = [];
  if (!env.SUPABASE_URL) missing.push("SUPABASE_URL");
  if (!(env.ALLOWED_ORIGINS || "").split(",").some((origin) => origin.trim())) missing.push("ALLOWED_ORIGINS");
  if (!env.SUPABASE_PUBLISHABLE_KEY) missing.push("SUPABASE_PUBLISHABLE_KEY");
  if (!env.SUPABASE_SECRET_KEY) missing.push("SUPABASE_SECRET_KEY");
  if (!env.AUTH_IDENTITY_HMAC_SECRET || env.AUTH_IDENTITY_HMAC_SECRET.length < 32) missing.push("AUTH_IDENTITY_HMAC_SECRET");
  if (typeof env.LOGIN_IP_RATE_LIMIT?.limit !== "function") missing.push("LOGIN_IP_RATE_LIMIT");
  if (typeof env.LOGIN_ACCOUNT_RATE_LIMIT?.limit !== "function") missing.push("LOGIN_ACCOUNT_RATE_LIMIT");
  return missing;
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
  return `staff-v1-${hex}@auth.retailos.invalid`;
}

function temporaryPassword() {
  const requiredGroups = [
    "ABCDEFGHJKLMNPQRSTUVWXYZ",
    "abcdefghijkmnopqrstuvwxyz",
    "23456789",
    PASSWORD_SPECIAL_CHARACTERS,
  ];
  const randomBytes = new Uint8Array(20);
  crypto.getRandomValues(randomBytes);
  const password = requiredGroups.map((group, index) => group[randomBytes[index] % group.length]);
  for (let index = requiredGroups.length; index < randomBytes.length; index += 1) {
    password.push(PASSWORD_ALPHABET[randomBytes[index] % PASSWORD_ALPHABET.length]);
  }
  // Shuffle the required characters so their positions are not predictable.
  for (let index = password.length - 1; index > 0; index -= 1) {
    const swapIndex = randomBytes[index] % (index + 1);
    [password[index], password[swapIndex]] = [password[swapIndex], password[index]];
  }
  return password.join("");
}

async function supabaseRequest(env, path, { method = "GET", body, token, admin = false } = {}) {
  const key = admin ? env.SUPABASE_SECRET_KEY : env.SUPABASE_PUBLISHABLE_KEY;
  const headers = { apikey: key, "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  else if (admin && key.startsWith("eyJ")) {
    // Legacy service_role is a JWT. Modern sb_secret_* keys must be sent
    // only through apikey; putting them in Authorization makes Supabase reject them.
    headers.authorization = `Bearer ${key}`;
  }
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

async function getProfile(env, userId, { useCache = false } = {}) {
  if (useCache) {
    const cached = profileCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) return cached.profile;
    if (cached) profileCache.delete(userId);
  }
  const query = new URLSearchParams({
    select: "user_id,employee_code,display_name,department_id,role,position_code,employment_type,status,must_change_password,credential_updated_at",
    user_id: `eq.${userId}`,
    limit: "1",
  });
  const { response, data } = await supabaseRequest(env, `/rest/v1/employee_accounts?${query}`, { admin: true });
  if (!response.ok || !Array.isArray(data)) throw new Error("profile_lookup_failed");
  const profile = data[0] || null;
  if (profile) {
    profileCache.set(userId, { profile, expiresAt: Date.now() + PROFILE_CACHE_TTL_MS });
    if (profileCache.size > 500) {
      for (const [key, value] of profileCache) if (value.expiresAt <= Date.now()) profileCache.delete(key);
      while (profileCache.size > 500) profileCache.delete(profileCache.keys().next().value);
    }
  } else profileCache.delete(userId);
  return profile;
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
  if (!STAFF_CODE_PATTERN.test(employeeCode) || !displayName || displayName.length > 120 || !DEPARTMENT_IDS.has(departmentId)) {
    return { error: "invalid_account_fields", status: 400 };
  }
  if (!ROLES.has(role)) return { error: "invalid_role", status: 400 };
  const positionCode = typeof payload.positionCode === "string" ? payload.positionCode : (role === "owner" ? null : "staff");
  const employmentType = typeof payload.employmentType === "string" ? payload.employmentType : null;
  if (role === "owner" && positionCode !== null) return { error: "invalid_owner_position", status: 400 };
  if (role === "employee" && !POSITIONS.has(positionCode)) return { error: "invalid_position", status: 400 };
  if ((positionCode === "staff" && !EMPLOYMENT_TYPES.has(employmentType)) || (positionCode !== "staff" && employmentType !== null)) return { error: "invalid_employment_type", status: 400 };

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
        position_code: positionCode,
        employment_type: employmentType,
        status: "active",
        must_change_password: true,
        credential_updated_at: new Date().toISOString(),
        created_by: actorId,
      },
    });
    if (!response.ok) throw new Error("profile_create_failed");
    profileCreated = true;
    await recordAudit(env, actorId, authUser.id, "account.created", { employeeCode, role, departmentId });
    return { account: { userId: authUser.id, employeeCode, displayName, departmentId, role, positionCode, employmentType }, temporaryPassword: password };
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

const jwksCache = new Map();

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function decodeJwtPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}

async function loadProjectJwks(env, forceRefresh = false) {
  const issuer = `${env.SUPABASE_URL.replace(/\/$/, "")}/auth/v1`;
  const cached = jwksCache.get(issuer);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.keys;
  const discoveryUrl = `${issuer}/.well-known/jwks.json${forceRefresh ? `?refresh=${Date.now()}` : ""}`;
  const response = await fetch(discoveryUrl, {
    headers: {
      accept: "application/json",
      ...(forceRefresh ? { "cache-control": "no-cache" } : {}),
    },
  });
  if (!response.ok) throw new Error("jwks_unavailable");
  const payload = await response.json();
  const keys = Array.isArray(payload?.keys) ? payload.keys : [];
  jwksCache.set(issuer, { keys, expiresAt: Date.now() + 600_000 });
  return keys;
}

async function verifyAsymmetricToken(env, token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header, claims;
  try {
    header = decodeJwtPart(parts[0]);
    claims = decodeJwtPart(parts[1]);
  } catch {
    return null;
  }
  if (!["ES256", "RS256"].includes(header?.alg) || typeof header.kid !== "string") return null;
  const issuer = `${env.SUPABASE_URL.replace(/\/$/, "")}/auth/v1`;
  const now = Math.floor(Date.now() / 1000);
  const audiences = Array.isArray(claims?.aud) ? claims.aud : [claims?.aud];
  if (
    claims?.iss !== issuer
    || !audiences.includes("authenticated")
    || claims?.role !== "authenticated"
    || typeof claims?.sub !== "string"
    || !claims.sub
    || !Number.isFinite(claims.iat)
    || claims.iat > now + 60
    || !Number.isFinite(claims.exp)
    || claims.exp <= now
    || (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > now))
  ) return null;

  const matchesJwk = (key) => key.kid === header.kid
    && (key.alg === undefined || key.alg === header.alg)
    && (key.use === undefined || key.use === "sig")
    && (key.key_ops === undefined || key.key_ops.includes("verify"));

  let keys;
  try { keys = await loadProjectJwks(env); } catch { return null; }
  let jwk = keys.find(matchesJwk);
  if (!jwk) {
    try {
      keys = await loadProjectJwks(env, true);
      jwk = keys.find(matchesJwk);
    } catch { return null; }
  }
  if (!jwk) return null;

  try {
    const algorithm = header.alg === "ES256"
      ? { name: "ECDSA", namedCurve: "P-256" }
      : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
    const verifyAlgorithm = header.alg === "ES256" ? { name: "ECDSA", hash: "SHA-256" } : { name: "RSASSA-PKCS1-v1_5" };
    const valid = await crypto.subtle.verify(
      verifyAlgorithm,
      key,
      decodeBase64Url(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
    );
    return valid ? { id: claims.sub, claims } : null;
  } catch {
    return null;
  }
}

async function isSessionLive(env, userId, sessionId, { allowFirstPasswordChange = false } = {}) {
  if (!UUID_PATTERN.test(sessionId || "")) return false;
  const rpc = allowFirstPasswordChange
    ? "retailos_is_password_change_session_live"
    : "retailos_is_session_live";
  const { response, data } = await supabaseRequest(env, `/rest/v1/rpc/${rpc}`, {
    method: "POST",
    admin: true,
    body: { p_user_id: userId, p_session_id: sessionId },
  });
  return response.ok && data === true;
}

async function verifyCaller(env, request, {
  requireAdmin = false,
  requireLiveSession = false,
  allowFirstPasswordChangeSession = false,
  sessionOnly = false,
} = {}) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const tokenParts = token.split(".");
  let header, claims;
  try {
    header = decodeJwtPart(tokenParts[0] || "");
    claims = decodeJwtPart(tokenParts[1] || "");
  } catch { return null; }
  let verifiedUser = null;
  if (["ES256", "RS256"].includes(header?.alg) && typeof header.kid === "string") {
    verifiedUser = await verifyAsymmetricToken(env, token);
    if (!verifiedUser) return null;
  } else if (header?.alg === "HS256") {
    const verified = await supabaseRequest(env, "/auth/v1/user", { token });
    if (!verified.response.ok || !verified.data?.id) return null;
    verifiedUser = verified.data;
  } else {
    return null;
  }
  // Internal service-binding callers that only need an operational-session decision
  // must not pay for or receive the employee profile projection.
  if (sessionOnly) {
    if (!await isSessionLive(env, verifiedUser.id, claims?.session_id)) return null;
    return { user: verifiedUser, profile: null, token };
  }
  const profile = await getProfile(env, verifiedUser.id, { useCache: !requireAdmin && new URL(request.url).pathname === "/auth/me" });
  if (!profile || profile.status !== "active") return null;
  if (requireAdmin && (profile.role !== "owner" || profile.must_change_password)) return null;
  if (requireAdmin || requireLiveSession || allowFirstPasswordChangeSession) {
    if (!await isSessionLive(env, verifiedUser.id, claims?.session_id, {
      allowFirstPasswordChange: allowFirstPasswordChangeSession,
    })) return null;
  }
  return { user: verifiedUser, profile, token };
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

  if (request.method === "GET" && url.pathname === "/admin/accounts/revision") {
    const result = await supabaseRequest(env, "/rest/v1/account_directory_revision?select=revision&singleton=eq.true&limit=1", { admin: true });
    if (!result.response.ok || !Array.isArray(result.data) || !result.data[0]) {
      return json({ error: "Không thể kiểm tra phiên bản danh sách tài khoản." }, 503);
    }
    return json({ revision: String(result.data[0].revision) });
  }

  if (request.method === "GET" && url.pathname === "/admin/accounts") {
    const query = new URLSearchParams({
      select: "user_id,employee_code,display_name,department_id,role,position_code,employment_type,status,must_change_password,created_at",
      order: "created_at.desc",
      limit: "200",
    });
    const result = await supabaseRequest(env, `/rest/v1/employee_accounts?${query}`, { admin: true });
    return result.response.ok ? json({ accounts: result.data }) : json({ error: "Không thể tải danh sách tài khoản." }, 503);
  }


  if (request.method === "POST" && url.pathname === "/admin/accounts/batch") {
    const body = await request.json().catch(() => null);
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!items.length || items.length > 50) {
      return json({ error: "Batch phải có từ 1 đến 50 dòng." }, 400);
    }

    const seenCodes = new Set();
    const prepared = [];
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const action = ["create", "update", "suspend", "activate"].includes(item?.action) ? item.action : "";
      const isLifecycleAction = action === "suspend" || action === "activate";
      const employeeCode = normalizeCode(item?.employeeCode);
      const displayName = typeof item?.displayName === "string" ? item.displayName.trim().replace(/\s+/g, " ") : "";
      const departmentId = typeof item?.departmentId === "string" ? item.departmentId.trim() : "";
      const positionCode = typeof item?.positionCode === "string" ? item.positionCode : "";
      const employmentType = typeof item?.employmentType === "string" ? item.employmentType : null;
      let error = "";
      if (!action) error = "invalid_action";
      else if (!STAFF_CODE_PATTERN.test(employeeCode)) error = "invalid_employee_code";
      else if (!isLifecycleAction && (!displayName || displayName.length > 120 || !DEPARTMENT_IDS.has(departmentId))) error = "invalid_account_fields";
      else if (!isLifecycleAction && !POSITIONS.has(positionCode)) error = "invalid_position";
      else if (!isLifecycleAction && ((positionCode === "staff" && !EMPLOYMENT_TYPES.has(employmentType)) || (positionCode !== "staff" && employmentType !== null))) error = "invalid_employment_type";
      else if (seenCodes.has(employeeCode)) error = "duplicate_employee_code_in_batch";
      seenCodes.add(employeeCode);
      if (error) { prepared.push({ index, action, employeeCode, error }); continue; }

      if (action === "update" || isLifecycleAction) {
        const query = new URLSearchParams({ select: "user_id,role,status,display_name,department_id,position_code,employment_type", employee_code: `eq.${employeeCode}`, limit: "1" });
        const lookup = await supabaseRequest(env, `/rest/v1/employee_accounts?${query}`, { admin: true });
        if (!lookup.response.ok) { prepared.push({ index, action, employeeCode, error: "account_lookup_failed" }); continue; }
        const target = lookup.data?.[0];
        if (!target) { prepared.push({ index, action, employeeCode, error: "account_not_found" }); continue; }
        if (target.role === "owner") { prepared.push({ index, action, employeeCode, error: "owner_is_not_mutable" }); continue; }
        prepared.push({ index, action, employeeCode, displayName, departmentId, positionCode, employmentType, target });
        continue;
      }
      const existingQuery = new URLSearchParams({ select: "user_id", employee_code: `eq.${employeeCode}`, limit: "1" });
      const existing = await supabaseRequest(env, `/rest/v1/employee_accounts?${existingQuery}`, { admin: true });
      if (!existing.response.ok) { prepared.push({ index, action, employeeCode, error: "account_lookup_failed" }); continue; }
      if (existing.data?.length) { prepared.push({ index, action, employeeCode, error: "employee_code_already_exists" }); continue; }
      prepared.push({ index, action, employeeCode, displayName, departmentId, positionCode, employmentType });
    }

    const results = [];
    for (const item of prepared) {
      if (item.error) {
        results.push({ index: item.index, employeeCode: item.employeeCode, status: "failed", error: item.error });
        continue;
      }
      try {
        if (item.action === "create") {
          const created = await createAccount(env, caller.user.id, item, "employee");
          if (created.error) results.push({ index: item.index, employeeCode: item.employeeCode, status: "failed", error: created.error });
          else results.push({ index: item.index, employeeCode: item.employeeCode, status: "created", account: created.account, temporaryPassword: created.temporaryPassword });
        } else if (item.action === "suspend" || item.action === "activate") {
          const target = item.target;
          if (item.action === "activate" && target.status === "active") {
            results.push({ index: item.index, employeeCode: item.employeeCode, status: "activated", alreadyActive: true });
            continue;
          }
          if (item.action === "suspend" && target.status === "suspended") {
            results.push({ index: item.index, employeeCode: item.employeeCode, status: "suspended", alreadySuspended: true });
            continue;
          }
          const nextStatus = item.action === "suspend" ? "suspended" : "active";
          const changedAt = new Date().toISOString();
          const changed = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(target.user_id)}`, {
            method: "PATCH", admin: true, body: { status: nextStatus, credential_updated_at: changedAt, updated_at: changedAt },
          });
          if (!changed.response.ok) {
            results.push({ index: item.index, employeeCode: item.employeeCode, status: "failed", error: "account_status_update_failed" });
            continue;
          }
          invalidateProfileCache(target.user_id);
          const authStatus = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(target.user_id)}`, {
            method: "PUT", admin: true, body: { ban_duration: item.action === "suspend" ? "876000h" : "none" },
          });
          if (!authStatus.response.ok && item.action === "activate") {
            await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(target.user_id)}`, {
              method: "PATCH", admin: true, body: { status: "suspended", credential_updated_at: new Date().toISOString(), updated_at: new Date().toISOString() },
            });
            invalidateProfileCache(target.user_id);
            results.push({ index: item.index, employeeCode: item.employeeCode, status: "failed", error: "auth_activation_failed" });
            continue;
          }
          await recordAudit(env, caller.user.id, target.user_id, item.action === "suspend" ? "account.suspended" : "account.activated", { source: "batch", authStatusApplied: authStatus.response.ok });
          results.push({ index: item.index, employeeCode: item.employeeCode, status: item.action === "suspend" ? "suspended" : "activated", authStatusApplied: authStatus.response.ok });
        } else {
          const target = item.target;
          const patch = {
            display_name: item.displayName,
            department_id: item.departmentId,
            position_code: item.positionCode,
            employment_type: item.employmentType,
            updated_at: new Date().toISOString(),
          };
          const updated = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(target.user_id)}`, { method: "PATCH", admin: true, body: patch });
          if (!updated.response.ok) {
            results.push({ index: item.index, employeeCode: item.employeeCode, status: "failed", error: "account_update_failed" });
            continue;
          }
          invalidateProfileCache(target.user_id);
          await recordAudit(env, caller.user.id, target.user_id, "account.profile_updated", {
            source: "batch",
            before: { displayName: target.display_name, departmentId: target.department_id, positionCode: target.position_code, employmentType: target.employment_type },
            after: { displayName: item.displayName, departmentId: item.departmentId, positionCode: item.positionCode, employmentType: item.employmentType },
          });
          results.push({ index: item.index, employeeCode: item.employeeCode, status: "updated" });
        }
      } catch {
        results.push({ index: item.index, employeeCode: item.employeeCode, status: "failed", error: "batch_item_failed" });
      }
    }
    return json({ results, summary: {
      total: results.length,
      created: results.filter((result) => result.status === "created").length,
      updated: results.filter((result) => result.status === "updated").length,
      suspended: results.filter((result) => result.status === "suspended").length,
      activated: results.filter((result) => result.status === "activated").length,
      failed: results.filter((result) => result.status === "failed").length,
    } });
  }

  if (request.method === "POST" && url.pathname === "/admin/accounts") {
    const body = await request.json().catch(() => null);
    if (body?.role && body.role !== "employee") {
      return json({ error: "Quyền hệ thống chỉ có Owner hoặc Employee; không thể cấp Owner qua thao tác này." }, 400);
    }
    const created = await createAccount(env, caller.user.id, body || {}, "employee");
    return created.error ? json({ error: created.error }, created.status) : json(created, 201);
  }

  const accountMatch = url.pathname.match(/^\/admin\/accounts\/([0-9a-f-]+)$/i);
  if (request.method === "PATCH" && accountMatch) {
    const targetId = accountMatch[1];
    const target = await getProfile(env, targetId);
    if (!target) return json({ error: "Không tìm thấy tài khoản." }, 404);
    if (target.role === "owner") return json({ error: "Không thể chỉnh sửa hồ sơ Owner tại đây." }, 403);
    const body = await request.json().catch(() => null);
    const displayName = typeof body?.displayName === "string" ? body.displayName.trim().replace(/\s+/g, " ") : target.display_name;
    const departmentId = typeof body?.departmentId === "string" ? body.departmentId : target.department_id;
    const positionCode = typeof body?.positionCode === "string" ? body.positionCode : target.position_code;
    const employmentType = body?.employmentType === null ? null : (typeof body?.employmentType === "string" ? body.employmentType : target.employment_type);
    if (!displayName || displayName.length > 120 || !DEPARTMENT_IDS.has(departmentId)) return json({ error: "Thông tin nhân viên không hợp lệ." }, 400);
    if (!POSITIONS.has(positionCode)) return json({ error: "Chức danh không hợp lệ." }, 400);
    if ((positionCode === "staff" && !EMPLOYMENT_TYPES.has(employmentType)) || (positionCode !== "staff" && employmentType !== null)) return json({ error: "Hình thức làm việc không hợp lệ." }, 400);
    const patch = { display_name: displayName, department_id: departmentId, position_code: positionCode, employment_type: employmentType, updated_at: new Date().toISOString() };
    const updated = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, { method: "PATCH", admin: true, body: patch });
    if (!updated.response.ok) return json({ error: "Không thể cập nhật hồ sơ nhân viên." }, 503);
    invalidateProfileCache(targetId);
    await recordAudit(env, caller.user.id, targetId, "account.profile_updated", { before: { displayName: target.display_name, departmentId: target.department_id, positionCode: target.position_code, employmentType: target.employment_type }, after: { displayName, departmentId, positionCode, employmentType } });
    return json({ success: true });
  }

  if (request.method === "DELETE" && accountMatch) {
    const targetId = accountMatch[1];
    if (targetId === caller.user.id) return json({ error: "Không thể tự xóa tài khoản Owner đang đăng nhập." }, 403);
    const target = await getProfile(env, targetId);
    if (!target) return json({ error: "Không tìm thấy tài khoản." }, 404);
    if (target.role === "owner") return json({ error: "Không thể xóa tài khoản Owner." }, 403);
    const snapshot = { employeeCode: target.employee_code, displayName: target.display_name, departmentId: target.department_id, positionCode: target.position_code, employmentType: target.employment_type, status: target.status };
    await recordAudit(env, caller.user.id, targetId, "account.delete_requested", snapshot);
    const deleted = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(targetId)}`, { method: "DELETE", admin: true });
    if (!deleted.response.ok) {
      await recordAudit(env, caller.user.id, targetId, "account.delete_failed", snapshot);
      return json({ error: "Không thể xóa danh tính Auth. Tài khoản chưa được xóa hoàn toàn." }, 503);
    }
    invalidateProfileCache(targetId);
    await recordAudit(env, caller.user.id, null, "account.deleted", { ...snapshot, deletedUserId: targetId });
    return json({ success: true });
  }

  const resetMatch = url.pathname.match(/^\/admin\/accounts\/([0-9a-f-]+)\/reset-password$/i);
  if (request.method === "POST" && resetMatch) {
    const targetId = resetMatch[1];
    const target = await getProfile(env, targetId);
    if (!target) return json({ error: "Không tìm thấy tài khoản." }, 404);
    if (target.role === "owner") return json({ error: "Không thể reset tài khoản Owner từ Account Management." }, 403);
    const password = temporaryPassword();
    const credentialUpdatedAt = new Date().toISOString();
    const profileUpdate = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, {
      method: "PATCH", admin: true, body: { must_change_password: true, credential_updated_at: credentialUpdatedAt, updated_at: credentialUpdatedAt },
    });
    if (!profileUpdate.response.ok) return json({ error: "Không thể cập nhật trạng thái đặt lại mật khẩu." }, 503);
    invalidateProfileCache(targetId);
    const updated = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
      method: "PUT", admin: true, body: { password },
    });
    if (!updated.response.ok) {
      await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, {
        method: "PATCH", admin: true, body: { must_change_password: target.must_change_password, credential_updated_at: target.credential_updated_at, updated_at: new Date().toISOString() },
      });
      return json({ error: "Không thể đặt lại mật khẩu." }, 503);
    }
    await recordAudit(env, caller.user.id, targetId, "account.password_reset");
    return json({ temporaryPassword: password });
  }

  const statusMatch = url.pathname.match(/^\/admin\/accounts\/([0-9a-f-]+)\/suspend$/i);
  if (request.method === "POST" && statusMatch) {
    const targetId = statusMatch[1];
    const target = await getProfile(env, targetId);
    if (!target) return json({ error: "Không tìm thấy tài khoản." }, 404);
    if (target.role === "owner") return json({ error: "Không thể khóa tài khoản Owner bằng thao tác này." }, 403);

    const credentialUpdatedAt = new Date().toISOString();
    const updated = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, {
      method: "PATCH", admin: true, body: { status: "suspended", credential_updated_at: credentialUpdatedAt, updated_at: credentialUpdatedAt },
    });
    if (!updated.response.ok) return json({ error: "Không thể khóa tài khoản." }, 503);
    invalidateProfileCache(targetId);
    const banned = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
      method: "PUT", admin: true, body: { ban_duration: "876000h" },
    });
    await recordAudit(env, caller.user.id, targetId, "account.suspended", { authBanApplied: banned.response.ok });
    return json({ success: true, authBanApplied: banned.response.ok });
  }

  const activateMatch = url.pathname.match(/^\/admin\/accounts\/([0-9a-f-]+)\/activate$/i);
  if (request.method === "POST" && activateMatch) {
    const targetId = activateMatch[1];
    const target = await getProfile(env, targetId);
    if (!target) return json({ error: "Không tìm thấy tài khoản." }, 404);
    if (target.role === "owner") return json({ error: "Không thể kích hoạt Owner bằng thao tác này." }, 403);

    if (target.status === "active") return json({ success: true, alreadyActive: true });

    const credentialUpdatedAt = new Date().toISOString();
    const activated = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, {
      method: "PATCH", admin: true, body: { status: "active", credential_updated_at: credentialUpdatedAt, updated_at: credentialUpdatedAt },
    });
    if (!activated.response.ok) return json({ error: "Không thể kích hoạt tài khoản." }, 503);
    invalidateProfileCache(targetId);

    const unbanned = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
      method: "PUT", admin: true, body: { ban_duration: "none" },
    });
    if (!unbanned.response.ok) {
      await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(targetId)}`, {
        method: "PATCH", admin: true, body: { status: "suspended", credential_updated_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      });
      return json({ error: "Không thể mở khóa tài khoản Auth. Tài khoản vẫn bị khóa trong RetailOS." }, 503);
    }
    await recordAudit(env, caller.user.id, targetId, "account.activated");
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
    const isReadyCheck = request.method === "GET" && url.pathname === "/ready";
    if (!isHealthCheck && !isReadyCheck && (
      !env.SUPABASE_URL
      || !env.SUPABASE_PUBLISHABLE_KEY
      || !env.SUPABASE_SECRET_KEY
      || !env.AUTH_IDENTITY_HMAC_SECRET
      || env.AUTH_IDENTITY_HMAC_SECRET.length < 32
    )) {
      return json({ error: "Dịch vụ xác thực chưa được cấu hình đầy đủ." }, 503, cors);
    }
    try {
      if (request.method === "GET" && url.pathname === "/health") return json({ ok: true, service: "retailos-auth" }, 200, cors);
      if (request.method === "GET" && url.pathname === "/ready") {
        const missing = readinessMissing(env);
        return missing.length
          ? json({ ok: false, service: "retailos-auth", missing }, 503, cors)
          : json({ ok: true, service: "retailos-auth", ready: true }, 200, cors);
      }
      if (request.method === "POST" && url.pathname === "/auth/login") return await handleLogin(request, env).then((response) => withCors(response, cors));
      if (request.method === "GET" && url.pathname === "/auth/verify") {
        const caller = await verifyCaller(env, request, { sessionOnly: true });
        if (!caller) return json({ error: "Phiên đăng nhập không hợp lệ." }, 401, cors);
        return new Response(null, { status: 204, headers: { ...cors, "cache-control": "no-store" } });
      }
      if (request.method === "GET" && url.pathname === "/auth/me") {
        const caller = await verifyCaller(env, request, { requireLiveSession: true });
        if (!caller) return json({ error: "Phiên đăng nhập không hợp lệ." }, 401, cors);
        return json({ profile: caller.profile }, 200, cors);
      }
      if (request.method === "POST" && url.pathname === "/auth/bootstrap") return await handleBootstrap(request, env).then((response) => withCors(response, cors));
      if (request.method === "POST" && url.pathname === "/auth/change-password") {
        // A forced-password-change account needs a live Auth session, but is intentionally
        // not yet eligible for the operational-session check used by all other routes.
        const caller = await verifyCaller(env, request, { allowFirstPasswordChangeSession: true });
        if (!caller) return json({ error: "Phiên đăng nhập không hợp lệ." }, 401, cors);
        const body = await request.json().catch(() => null);
        const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
        const password = typeof body?.password === "string" ? body.password : "";
        if (!currentPassword || currentPassword.length > 128) return json({ error: "Cần xác minh mật khẩu hiện tại." }, 400, cors);
        if (!isValidEmployeePassword(password)) return json({ error: "Mật khẩu mới phải có từ 8 đến 128 ký tự, gồm chữ thường, chữ in hoa, chữ số và ký tự đặc biệt." }, 400, cors);
        if (password === currentPassword) return json({ error: "Mật khẩu mới phải khác mật khẩu hiện tại." }, 400, cors);
        if (!env.LOGIN_IP_RATE_LIMIT || !env.LOGIN_ACCOUNT_RATE_LIMIT) {
          return json({ error: "Dịch vụ xác thực chưa được cấu hình đầy đủ." }, 503, cors);
        }
        const [byIp, byAccount] = await Promise.all([
          env.LOGIN_IP_RATE_LIMIT.limit({ key: getIp(request) }),
          env.LOGIN_ACCOUNT_RATE_LIMIT.limit({ key: caller.profile.employee_code }),
        ]);
        if (!byIp.success || !byAccount.success) return json({ error: "Bạn thao tác quá nhanh. Vui lòng thử lại sau." }, 429, cors);
        const email = await authEmail(caller.profile.employee_code, env.AUTH_IDENTITY_HMAC_SECRET);
        const verified = await supabaseRequest(env, "/auth/v1/token?grant_type=password", {
          method: "POST", body: { email, password: currentPassword },
        });
        if (!verified.response.ok || verified.data?.user?.id !== caller.user.id || !verified.data?.refresh_token) {
          return json({ error: "Mật khẩu hiện tại không chính xác." }, 400, cors);
        }
        const revoked = await supabaseRequest(env, "/auth/v1/logout?scope=global", {
          method: "POST", token: verified.data.access_token,
        });
        if (!revoked.response.ok) return json({ error: "Không thể kết thúc các phiên đăng nhập cũ. Hãy thử lại." }, 503, cors);
        const changed = await supabaseRequest(env, `/auth/v1/admin/users/${encodeURIComponent(caller.user.id)}`, {
          method: "PUT", admin: true, body: { password },
        });
        if (!changed.response.ok) return json({ error: "Các phiên cũ đã kết thúc nhưng chưa thể cập nhật mật khẩu. Hãy đăng nhập lại bằng mật khẩu hiện tại." }, 503, cors);
        const profileUpdate = await supabaseRequest(env, `/rest/v1/employee_accounts?user_id=eq.${encodeURIComponent(caller.user.id)}`, {
          method: "PATCH", admin: true, body: { must_change_password: false, credential_updated_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        });
        if (!profileUpdate.response.ok) return json({ error: "Đã đổi mật khẩu nhưng chưa hoàn tất trạng thái. Hãy đăng nhập lại bằng mật khẩu mới." }, 503, cors);
        await recordAudit(env, caller.user.id, caller.user.id, "account.password_changed");
        return json({ success: true, reauthenticate: true }, 200, cors);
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
