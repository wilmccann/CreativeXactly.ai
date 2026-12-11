import { useRef, useState } from "react";
import { ApiError, score, type CreativeRecord } from "../lib/api";
import { readBatch, resultsCsv, TEMPLATE, type BatchItem } from "../lib/batch";
import { Alert, Badge, Section } from "./ui";

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function Batch({ onOpen }: { onOpen: (r: CreativeRecord) => void }) {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const stop = useRef(false);

  const load = async (file?: File) => {
    if (!file) return;
    const r = readBatch(await file.text());
    setItems(r.items); setError(r.error ?? "");
  };
  const patch = (row: number, p: Partial<BatchItem>) => setItems((all) => all.map((i) => (i.row === row ? { ...i, ...p } : i)));

  const scoreOne = async (item: BatchItem) => {
    patch(item.row, { status: "running", error: undefined });
    for (let attempt = 0; ; attempt++) {
      try {
        patch(item.row, { status: "done", record: await score(item.imageUrl, item.context, item.metadata) });
        return;
      } catch (e) {
        if (e instanceof ApiError && e.status === 429 && attempt < 3) { await new Promise((r) => setTimeout(r, 4000 * 2 ** attempt)); continue; }
        patch(item.row, { status: "error", error: (e as Error).message });
        return;
      }
    }
  };
  const start = async () => {
    stop.current = false; setRunning(true);
    const queue = items.filter((i) => i.status === "pending" || i.status === "error");
    await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length && !stop.current) await scoreOne(queue.shift()!); }));
    setRunning(false);
  };
  const todo = items.filter((i) => i.status === "pending" || i.status === "error").length;
  const done = items.filter((i) => i.status === "done").length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Score a batch</h1>
      <Section title="Upload a CSV" sub="One row per creative. Three are scored at a time, so keep this tab open.">
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-wrap gap-3 items-center">
          <input type="file" accept=".csv,text/csv" aria-label="CSV file" disabled={running} className="text-sm" onChange={(e) => load(e.target.files?.[0])} />
          <button className="btn-quiet" onClick={() => download("sleep-ad-template.csv", TEMPLATE)}>Download template</button>
        </div>
      </Section>
      {items.length > 0 && (
        <Section title={`${done} of ${items.length} scored`}>
          <div className="flex flex-wrap gap-2">
            {running ? <button className="btn-quiet" onClick={() => { stop.current = true; }}>Stop</button> : todo > 0 && <button className="btn-primary" onClick={start}>Score {todo} {todo === 1 ? "creative" : "creatives"}</button>}
            {done > 0 && <button className="btn-quiet" onClick={() => download("sleep-ad-results.csv", resultsCsv(items))}>Download results</button>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500"><tr><th className="py-2 pr-3 font-medium">Row</th><th className="pr-3 font-medium">Advertiser</th><th className="pr-3 font-medium">Creative</th><th className="pr-3 font-medium">Claims</th><th className="pr-3 font-medium">Result</th></tr></thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((i) => (
                  <tr key={i.row} className="align-top">
                    <td className="py-2 pr-3 tabular-nums">{i.row}</td>
                    <td className="py-2 pr-3">{i.context.advertiserName}{i.warnings.map((w) => <p key={w} className="text-xs text-amber-800">{w}</p>)}</td>
                    <td className="py-2 pr-3 tabular-nums">{i.record?.creative_score ?? "–"}</td>
                    <td className="py-2 pr-3">{i.record ? <Badge>{i.record.compliance_verdict}</Badge> : "–"}</td>
                    <td className="py-2 pr-3">{i.record ? <button className="text-night-700 underline" onClick={() => onOpen(i.record!)}>{i.record.recommendation}</button> : i.error ? <span className="text-red-700">{i.error}</span> : i.status === "running" ? "Scoring…" : "Waiting"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
