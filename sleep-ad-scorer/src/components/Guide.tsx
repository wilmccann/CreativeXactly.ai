import { useState } from "react";
import { RED_FLAGS, SLEEP_PRODUCTS } from "../../base44/shared/sleepReference.ts";
import { Badge } from "./ui";

export default function Guide() {
  const [q, setQ] = useState("");
  const hit = (o: object) => Object.values(o).join(" ").toLowerCase().includes(q.trim().toLowerCase());
  const products = SLEEP_PRODUCTS.filter(hit);
  const flags = RED_FLAGS.filter(hit);
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Claims guide</h1>
        <input className="field max-w-md" aria-label="Search the claims guide" placeholder="Search products and red flags" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <h2 className="font-semibold">Product types ({products.length})</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {products.map((p) => (
          <article key={p.id} className="card text-sm space-y-2">
            <div className="flex justify-between gap-3"><h3 className="font-medium">{p.treatment}</h3><Badge>{p.baselineRisk}</Badge></div>
            <p className="text-slate-500">{p.condition} · {p.regulatoryBucket}</p>
            <p><span className="font-medium">May claim:</span> {p.authorizedScope || "Nothing verified"}</p>
            <p><span className="font-medium">Goes too far:</span> {p.exceedingClaims}</p>
          </article>
        ))}
      </div>
      <h2 className="font-semibold">Red flags ({flags.length})</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {flags.map((f) => (
          <article key={f.id} className="card text-sm space-y-2">
            <div className="flex justify-between gap-3"><h3 className="font-medium">{f.title}</h3><Badge>{f.risk}</Badge></div>
            <p className="text-slate-600">{f.detect}</p>
            {f.example && <p><span className="font-medium">Example:</span> {f.example}</p>}
            <p><span className="font-medium">Safer:</span> {f.saferAlternative}</p>
            <p className="text-xs text-slate-500">{f.id} · {f.legalBasis}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
