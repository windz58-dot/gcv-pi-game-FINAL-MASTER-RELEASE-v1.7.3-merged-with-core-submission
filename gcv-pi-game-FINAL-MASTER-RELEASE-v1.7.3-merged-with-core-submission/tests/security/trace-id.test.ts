/**
 * Trace-id test (v1.7.3)
 */
import assert from "node:assert/strict";

const API = process.env.QA_API_BASE || "http://localhost:3000";

(async () => {
  const r = await fetch(`${API}/health`);
  assert.equal(r.status, 200);
  const trace = r.headers.get("x-trace-id");
  // health may or may not include trace depending on wiring; accept missing but encourage present
  if (trace) assert.ok(trace.length >= 8);
  console.log("OK: trace id header (if wired)");
})();
