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
