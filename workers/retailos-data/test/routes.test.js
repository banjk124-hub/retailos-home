import test from "node:test";
import assert from "node:assert/strict";
import worker from "../index.js";

test("ws-check returns a structured 401 when Authorization is missing", async () => {
  const response = await worker.fetch(new Request("https://data.example/v1/ws-check"), {
    AUTH_API_URL: "https://retailos-auth-dev.go-retailos.workers.dev",
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Authentication is required." });
  assert.ok((response.headers.get("content-type") || "").includes("application/json"));
});

test("WebSocket route returns a structured 401 when authenticated subprotocol is missing", async () => {
  const response = await worker.fetch(new Request("https://data.example/ws"), {});
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Authenticated WebSocket subprotocol is required." });
  assert.ok((response.headers.get("content-type") || "").includes("application/json"));
});

test("untrusted browser origins are rejected by async diagnostic routes without leaking an exception", async () => {
  const response = await worker.fetch(new Request("https://data.example/v1/ws-check", {
    headers: { Origin: "https://attacker.example" },
  }), {});
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: "Origin is not allowed." });
});


test("ws-check verifies employee sessions through the Auth Worker service binding", async () => {
  let authRequest;
  const env = {
    AUTH_SERVICE: {
      fetch: async (request) => {
        authRequest = request;
        return Response.json({ profile: { status: "active" } }, { status: 200 });
      },
    },
    SNAPSHOT_HUB: {
      idFromName: () => "snapshot-hub-id",
      get: () => ({ fetch: async () => Response.json({ ok: true }, { status: 200 }) }),
    },
  };
  const response = await worker.fetch(new Request("https://data.example/v1/ws-check", {
    headers: { Authorization: "Bearer test-access-token" },
  }), env);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    originAllowed: true,
    employeeAuth: "verified",
    snapshotHub: "reachable",
  });
  assert.equal(new URL(authRequest.url).pathname, "/auth/me");
  assert.equal(authRequest.headers.get("Authorization"), "Bearer test-access-token");
});

test("ws-check preserves invalid-session handling through the Auth Worker service binding", async () => {
  const response = await worker.fetch(new Request("https://data.example/v1/ws-check", {
    headers: { Authorization: "Bearer expired-token" },
  }), {
    AUTH_SERVICE: { fetch: async () => Response.json({ error: "invalid session" }, { status: 401 }) },
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Employee session is not valid." });
});

test("ws-check reports non-auth upstream failures without exposing credentials", async () => {
  const response = await worker.fetch(new Request("https://data.example/v1/ws-check", {
    headers: { Authorization: "Bearer test-access-token" },
  }), {
    AUTH_SERVICE: { fetch: async () => Response.json({ error: "internal" }, { status: 500 }) },
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /Auth upstream HTTP 500/);
});
