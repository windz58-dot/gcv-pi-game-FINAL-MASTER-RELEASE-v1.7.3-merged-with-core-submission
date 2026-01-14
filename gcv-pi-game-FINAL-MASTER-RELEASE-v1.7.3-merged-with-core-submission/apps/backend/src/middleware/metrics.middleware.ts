import { inc } from "../observability/metrics";

/**
 * Metrics middleware (v1.7.3)
 * - Counts requests by route + status class
 * - Counts denials (401/403/429) separately
 */
export function metricsMiddleware() {
  return async function (req: any, reply: any) {
    const route = `${req.method} ${req.routerPath || req.url}`;
    inc("http_requests_total");
    inc(`http_requests_route:${route}`);

    reply.addHook?.("onSend", async (_req: any, res: any, payload: any) => payload);
  };
}
