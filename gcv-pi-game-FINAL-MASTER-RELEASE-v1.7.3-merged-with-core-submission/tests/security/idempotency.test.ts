/**
 * Idempotency test (v1.7.1)
 * Requires backend to have idempotencyGuard enabled and Redis available.
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";

const API = process.env.QA_API_BASE || "http://localhost:3000";
const UID_HEADER = process.env.QA_PI_UID_HEADER || "x-pi-user-id";
const UID_VALUE = process.env.QA_PI_UID_VALUE || "123";

async function start() {
  const r = await fetch(`${API}/pong/session/start`, {
    method: "POST",
    headers: { "content-type": "application/json", [UID_HEADER]: UID_VALUE, "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({})
  });
  return r.json();
}

async function complete(sessionId: string, token: string, idem: string) {
  const r = await fetch(`${API}/pong/session/complete`, {
    method: "POST",
    headers: { "content-type": "application/json", [UID_HEADER]: UID_VALUE, "Idempotency-Key": idem },
    body: JSON.stringify({ sessionId, token, score: 5000 })
  });
  return { status: r.status, body: await r.json().catch(()=>({})) };
}

(async () => {
  const s = await start();
  assert.ok(s.sessionId && s.token);

  const idem = crypto.randomUUID();
  const a = await complete(s.sessionId, s.token, idem);
  const b = await complete(s.sessionId, s.token, idem);

  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.ok(b.body.note || b.body.ok);

  console.log("OK: idempotency behavior");
})();
