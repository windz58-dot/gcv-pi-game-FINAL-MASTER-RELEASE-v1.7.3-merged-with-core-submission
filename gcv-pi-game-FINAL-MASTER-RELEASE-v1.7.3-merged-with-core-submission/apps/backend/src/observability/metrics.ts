/**
 * Minimal Metrics (v1.7.3)
 * Exposes JSON counters to avoid vendor lock-in.
 * Can be bridged to Prometheus/OTel by Pi operators.
 */

type Counters = Record<string, number>;
const counters: Counters = Object.create(null);

export function inc(name: string, by = 1) {
  counters[name] = (counters[name] || 0) + by;
}

export function snapshot() {
  return { ok: true, counters: { ...counters }, ts: new Date().toISOString() };
}
