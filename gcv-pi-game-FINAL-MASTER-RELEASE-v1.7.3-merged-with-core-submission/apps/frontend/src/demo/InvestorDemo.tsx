import React from "react";
import { SeasonPass } from "../vip/SeasonPass";

export default function InvestorDemo() {
  const apiBase = (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

  return (
    <div style={{ maxWidth: 980, margin: "24px auto", padding: 16 }}>
      <h1 style={{ marginBottom: 4 }}>Investor / Core Team Demo</h1>
      <p style={{ marginTop: 0, color: "#555" }}>
        Season Pass NFT unlocks VIP access, 6 Pong attempts, and VIP rewards. Demo mode is read-only by default.
      </p>

      <div style={{ display: "grid", gap: 14 }}>
        <SeasonPass apiBase={apiBase} />

        <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16 }}>
          <h2 style={{ marginTop: 0 }}>Pong (VIP Gated)</h2>
          <p style={{ color: "#444" }}>
            Start a session consumes an attempt (server-side). Completion finalizes and routes rewards by tier.
          </p>
          <ol style={{ marginBottom: 0 }}>
            <li>POST /pong/session/start</li>
            <li>POST /pong/session/complete</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
