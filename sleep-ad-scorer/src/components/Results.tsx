import type { CreativeRecord } from "../lib/api";
import OasisPanel from "./OasisPanel";
import { Alert, Badge, Bar, Section, toneClass, toneOf } from "./ui";

const LABELS: Record<string, string> = {
  vertical_format_fit: "Vertical format fit", hook_strength: "Hook strength", native_feel: "Native feel", sound_on_viability: "Sound-on viability",
  text_overlay_quality: "Text overlay quality", human_presence: "Human presence", cta_clarity: "Call to action",
};
const SOURCE = { rule: "Found by a rule", ai: "Found by AI", both: "Found by a rule and AI" };

export default function Results({ record, onChange, onBack, backLabel }: { record: CreativeRecord; onChange: (r: CreativeRecord) => void; onBack: () => void; backLabel: string }) {
  const r = record.result;
  const c = r.compliance;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{record.metadata.productName || record.advertiser_name}</h1>
          <p className="text-sm text-slate-500 mt-1">{record.ref} · {record.advertiser_name} · {record.product_type}</p>
        </div>
        <button className="btn-quiet" onClick={onBack}>{backLabel}</button>
      </div>

      <div className={`rounded-xl border p-5 ${toneClass(toneOf(r.recommendation))}`}>
        <p className="text-xl font-semibold">{r.recommendation}</p>
        <p className="text-sm mt-1">{c.verdict}. {c.reason}</p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <Section title={`Claims check: ${c.findings.length} red ${c.findings.length === 1 ? "flag" : "flags"}`} sub={`${record.regulatory_bucket} · ${record.condition}`}>
            {c.notes.map((n) => <Alert key={n} tone="warn">{n}</Alert>)}
            {c.findings.length === 0 && <p className="text-sm text-slate-600">None of the red flags matched. This isn't a legal clearance.</p>}
            <ul className="divide-y divide-slate-200">
              {c.findings.map((f) => (
                <li key={f.id} className="py-4 first:pt-0 last:pb-0 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2"><Badge tone={f.risk === "High" ? "bad" : "warn"}>{f.risk}</Badge><span className="font-medium">{f.title}</span></div>
                  <blockquote className="border-l-2 border-slate-300 pl-3 text-slate-700 break-words">{f.evidence}</blockquote>
                  {f.explanation && <p className="text-slate-600">{f.explanation}</p>}
                  <p><span className="font-medium text-emerald-800">Safer:</span> {f.saferAlternative}</p>
                  <p className="text-xs text-slate-500">{f.id} · {f.legalBasis} · {SOURCE[f.source]}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Creative fit">
            <ul className="space-y-4">
              {Object.entries(r.dimensions).map(([k, d]) => (
                <li key={k} className="space-y-1">
                  <div className="flex justify-between text-sm"><span className="font-medium">{LABELS[k] ?? k}</span><span className="tabular-nums">{d.score}</span></div>
                  <Bar value={d.score} />
                  <p className="text-sm text-slate-600">{d.reasoning}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="card space-y-4">
            <img src={record.image_url} alt={`Creative ${record.ref}`} className="w-full max-h-80 object-contain rounded-lg bg-slate-100" />
            <Score label="Creative" value={r.overall_creative_score} />
            <Score label="Compliance" value={c.score} />
            <Score label="Signal and catalog" value={r.signal_catalog_score} note={r.signal_reasoning} />
          </div>
          <OasisPanel key={record.id} record={record} onChange={onChange} />
          <Section title="Next steps">
            <List title="Keep" items={r.top_strengths} />
            <List title="Improve" items={r.top_improvements} />
          </Section>
        </div>
      </div>
    </div>
  );
}

function Score({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-baseline"><span className="text-sm font-medium">{label}</span><span className="text-lg font-semibold tabular-nums">{value}<span className="text-xs text-slate-500 font-normal"> / 100</span></span></div>
      <Bar value={value} />
      {note && <p className="text-xs text-slate-500">{note}</p>}
    </div>
  );
}
function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return <div><h3 className="text-sm font-medium mb-1">{title}</h3><ul className="list-disc pl-5 text-sm text-slate-600 space-y-1">{items.map((i) => <li key={i}>{i}</li>)}</ul></div>;
}
