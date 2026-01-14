/**
 * Session Store (v1.7.1)
 * Production-grade concurrency: store sessions in Redis (or DB) rather than memory.
 */
export type PongSession = {
  sessionId: string;
  wallet: string;
  attemptKey: string;
  token: string;
  createdAtMs: number;
  finalized: boolean;
  expiresAtMs: number;
};

export interface SessionStore {
  put(session: PongSession): Promise<void>;
  get(sessionId: string): Promise<PongSession | null>;
  markFinalized(sessionId: string): Promise<boolean>; // true if changed false->true
  delete(sessionId: string): Promise<void>;
}
