import { useEffect, useState } from "react";
import { history, type CreativeRecord } from "../lib/api";
import { Alert, Badge } from "./ui";

export default function History({ onOpen }: { onOpen: (r: CreativeRecord) => void }) {
  const [rows, setRows] = useState<CreativeRecord[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { history().then(setRows).catch(() => setError("Couldn't load past scores. Reload the page to try again.")); }, []);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Scored creatives</h1>
      {error && <Alert>{error}</Alert>}
      {!error && !rows && <p className="text-sm text-slate-500">Loading…</p>}
      {rows?.length === 0 && <p className="text-sm text-slate-500">Nothing scored yet.</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {rows?.map((r) => (
          <button key={r.id} onClick={() => onOpen(r)} className="card min-w-0 text-left hover:border-night-500 space-y-3">
            <img src={r.image_url} alt="" className="w-full h-36 object-contain bg-slate-100 rounded-lg" />
            <div>
              <p className="font-medium truncate">{r.metadata?.productName || r.advertiser_name}</p>
              <p className="text-xs text-slate-500 truncate">{r.ref} · {r.product_type}</p>
            </div>
            <div className="flex flex-wrap gap-1.5"><Badge>{r.recommendation}</Badge><Badge>{r.review_status}</Badge></div>
            <p className="text-sm text-slate-600">Creative {r.creative_score} · {r.compliance_verdict}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
