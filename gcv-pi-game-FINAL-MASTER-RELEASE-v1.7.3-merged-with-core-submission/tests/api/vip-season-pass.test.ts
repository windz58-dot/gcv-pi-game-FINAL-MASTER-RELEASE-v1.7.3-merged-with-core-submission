/**
 * v1.7 Season Pass — API tests (framework-agnostic)
 * These tests assert the contract for VIP gating and attempts.
 *
 * Replace fetch base URL and runner to match your monorepo.
 */

import assert from "node:assert/strict";

const API = process.env.QA_API_BASE || "http://localhost:3000";
const UID_HEADER = process.env.QA_PI_UID_HEADER || "x-pi-user-id";
const UID_VALUE = process.env.QA_PI_UID_VALUE || "123";

async function j(path: string, opts: any = {}) {
  const r = await fetch(`${API}${path}`, opts);
  const txt = await r.text();
  let body: any = null;
  try { body = JSON.parse(txt); } catch { body = txt; }
  return { status: r.status, body };
}

(async () => {
  // status should be 200 with attempts payload
  const st = await j("/vip/status", { headers: { [UID_HEADER]: UID_VALUE } });
  assert.equal(st.status, 200);
  assert.ok(st.body.attempts);
  assert.ok(typeof st.body.attempts.remaining === "number");

  console.log("OK: vip/status contract");
})();
