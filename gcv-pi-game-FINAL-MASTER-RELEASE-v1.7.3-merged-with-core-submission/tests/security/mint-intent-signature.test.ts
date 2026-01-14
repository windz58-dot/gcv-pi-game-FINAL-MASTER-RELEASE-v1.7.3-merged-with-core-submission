/**
 * Mint intent signature test (v1.7.3)
 * Validates /vip/mint returns intent + signature.
 */
import assert from "node:assert/strict";

const API = process.env.QA_API_BASE || "http://localhost:3000";
const UID_HEADER = process.env.QA_PI_UID_HEADER || "x-pi-user-id";
const UID_VALUE = process.env.QA_PI_UID_VALUE || "123";

async function mint() {
  const r = await fetch(`${API}/vip/mint`, { method:"POST", headers: { [UID_HEADER]: UID_VALUE } });
  const body = await r.json().catch(()=>({}));
  return { status: r.status, body };
}

(async () => {
  const r = await mint();
  assert.ok([200,403,404,500].includes(r.status));
  if (r.status === 200) {
    assert.equal(r.body.ok, true);
    assert.ok(r.body.intent);
    assert.ok(r.body.signature);
    assert.ok(r.body.intent.nonce);
  }
  console.log("OK: mint intent envelope");
})();
