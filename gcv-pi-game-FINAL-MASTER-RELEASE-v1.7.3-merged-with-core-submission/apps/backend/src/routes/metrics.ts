import { snapshot } from "../observability/metrics";

/**
 * GET /metrics
 * Minimal JSON metrics snapshot for pilot/ops; can be scraped and bridged.
 */
export async function metricsRoutes(app: any) {
  app.get("/metrics", async () => snapshot());
}
