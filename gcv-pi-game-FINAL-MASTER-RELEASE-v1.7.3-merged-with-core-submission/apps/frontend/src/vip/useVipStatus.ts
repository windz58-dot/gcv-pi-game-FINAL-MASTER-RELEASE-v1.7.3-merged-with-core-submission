import { useEffect, useState } from "react";

export type VipStatus = {
  ok: boolean;
  pass: { hasPass: boolean; tier: "VIP" | null; seasonId: string };
  attempts: { remaining: number; used: number; max: number; windowKey: string };
};

export function useVipStatus(apiBase: string) {
  const [data, setData] = useState<VipStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function run() {
      setLoading(true);
      const r = await fetch(`${apiBase}/vip/status`, { headers: { "x-pi-user-id": "DEMO" } });
      const j = await r.json().catch(() => null);
      if (alive) setData(j);
      if (alive) setLoading(false);
    }
    run();
    return () => { alive = false; };
  }, [apiBase]);

  return { data, loading };
}
