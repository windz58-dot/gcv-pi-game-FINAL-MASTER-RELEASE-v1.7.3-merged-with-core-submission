/**
 * Trace Middleware (v1.7.3)
 * - Generates/propagates a trace id for each request
 * - Adds `x-trace-id` to response
 * - Makes trace id available at req.traceId
 */
import crypto from "node:crypto";

export function traceMiddleware() {
  return async function (req: any, reply: any) {
    const incoming = req.headers["x-trace-id"];
    const traceId = incoming ? String(incoming) : crypto.randomUUID();
    req.traceId = traceId;
    reply.header("x-trace-id", traceId);
  };
}
