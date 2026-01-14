import { inc } from "../observability/metrics";

/**
 * Fastify hook to record status codes (v1.7.3)
 * Use as: app.addHook('onResponse', metricsOnResponse())
 */
export function metricsOnResponse() {
  return async function (req: any, reply: any) {
    const status = reply.statusCode || 0;
    const klass = Math.floor(status / 100);
    inc(`http_responses_${klass}xx`);
    if ([401,403,429].includes(status)) inc(`http_denied_${status}`);
  };
}
