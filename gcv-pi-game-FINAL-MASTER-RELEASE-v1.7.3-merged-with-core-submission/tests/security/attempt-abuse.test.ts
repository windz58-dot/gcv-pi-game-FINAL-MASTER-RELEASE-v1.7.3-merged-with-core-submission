/**
 * Attempt abuse test (v1.7)
 * Validates that >6 sessions cannot be started within a window when VIP gating enabled.
 *
 * Note: requires vipSeasonPass.enabled=true and requirePassForVip=false OR a VIP identity in test env.
 */

import assert from "node:assert/strict";

const API = process.env.QA_API_BASE || "http://localhost:3000";
const UID_HEADER = process.env.QA_PI_UID_HEADER || "x-pi-user-id";
const UID_VALUE = process.env.QA_PI_UID_VALUE || "123";

async function start() {
  const r = await fetch(`${API}/pong/session/start`, {
    method: "POST",
    headers: { "content-type": "application/json", [UID_HEADER]: UID_VALUE },
    body: JSON.stringify({})
  });
  return { status: r.status, body: await r.json().catch(()=>({})) };
}

(async () => {
  const results = [];
  for (let i = 0; i < 7; i++) results.push(await start());

  const okCount = results.filter(r => r.status === 200).length;
  const limited = results.filter(r => r.status === 429 || r.status === 403).length;

  // At most 6 successes
  assert.ok(okCount <= 6, `expected <=6 successes, got ${okCount}`);
  assert.ok(limited >= 1, `expected at least one rate/attempt denial`);

  console.log("OK: attempt abuse protection");
})();
