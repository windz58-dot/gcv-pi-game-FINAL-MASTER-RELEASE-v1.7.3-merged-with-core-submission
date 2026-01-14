import React, { useMemo, useState } from "react";
import { useVipStatus } from "./useVipStatus";

export function SeasonPass({ apiBase }: { apiBase: string }) {
  const { data, loading } = useVipStatus(apiBase);
  const [minting, setMinting] = useState(false);
  const hasVip = !!data?.pass?.hasPass;

  const copy = useMemo(() => {
    if (loading) return "Loading VIP status...";
    if (hasVip) return "VIP Active — Season Pass detected.";
    return "Mint Season Pass NFT to unlock VIP access + 6 Pong attempts + VIP rewards.";
  }, [loading, hasVip]);

  async function mint() {
    setMinting(true);
    try {
      const r = await fetch(`${apiBase}/vip/mint`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-pi-user-id": "DEMO" },
        body: JSON.stringify({})
      });
      const j = await r.json();
      alert(j?.ok ? "Mint intent created (operator will wire actual mint tx)." : (j?.error || "Mint failed"));
    } finally {
      setMinting(false);
    }
  }

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 16 }}>
      <h2 style={{ marginTop: 0 }}>Season Pass (VIP)</h2>
      <p style={{ color: "#444" }}>{copy}</p>

      {data?.attempts && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <span><b>Attempts:</b> {data.attempts.remaining} / {data.attempts.max}</span>
          <span><b>Window:</b> {data.attempts.windowKey}</span>
        </div>
      )}

      {!hasVip && (
        <button
          onClick={mint}
          disabled={minting}
          style={{ marginTop: 12, padding: "10px 14px", borderRadius: 12, border: "1px solid #111", background: "#111", color: "white" }}
        >
          {minting ? "Preparing..." : "Mint Season Pass NFT"}
        </button>
      )}
    </div>
  );
}
