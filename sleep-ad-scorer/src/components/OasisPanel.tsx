import { useCallback, useEffect, useState } from "react";
import { decide, oasisConnect, oasisReplies, oasisSend, oasisStatus, type CreativeRecord, type OasisStatus, type ReviewStatus } from "../lib/api";
import type { OasisReply } from "../../base44/shared/oasis.ts";
import { Alert, Badge, Field, Section } from "./ui";

export default function OasisPanel({ record, onChange }: { record: CreativeRecord; onChange: (r: CreativeRecord) => void }) {
  const [status, setStatus] = useState<OasisStatus | null>(null);
  const [replies, setReplies] = useState<OasisReply[]>([]);
  const [thinking, setThinking] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const sent = Boolean(record.oasis_message_id);

  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name); setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  };
  useEffect(() => { oasisStatus().then(setStatus).catch((e) => setError(e.message)); }, []);

  const refresh = useCallback(async () => {
    const r = await oasisReplies(record.id);
    setReplies(r.replies);
    setThinking(r.thinking);
  }, [record.id]);
  useEffect(() => {
    setReplies([]);
    if (!sent) return;
    // Poll while this page is in view, for up to 10 minutes.
    let checks = 0;
    const tick = () => { if (!document.hidden && checks++ < 120) refresh().catch(() => {}); };
    tick();
    const timer = setInterval(tick, 5000);
    return () => clearInterval(timer);
  }, [sent, refresh]);

  const decideAs = (d: ReviewStatus) => run(d, async () => { onChange(await decide(record.id, d, note)); setNote(""); });
  const blocked = record.compliance_verdict === "Do not run";

  return (
    <Section title="Team review in Oasis" sub={status ? `${status.teammate} gives a first opinion in the "${status.room}" room. A person decides.` : undefined}>
      {error && <Alert>{error}</Alert>}

      {status && !status.hasKey && <Alert tone="warn">Oasis isn't set up yet. An app admin needs to add the OASIS_API_KEY secret.</Alert>}
      {status?.hasKey && !status.connected && (status.isAdmin
        ? <div className="space-y-2">
            <p className="text-sm text-slate-600">This adds a teammate and a private room to your Oasis workspace.</p>
            <button className="btn-primary" disabled={!!busy} onClick={() => run("connect", async () => setStatus(await oasisConnect()))}>{busy === "connect" ? "Connecting…" : "Connect Oasis"}</button>
          </div>
        : <Alert tone="warn">Ask an app admin to connect Oasis.</Alert>)}
      {status?.connected && !sent && (
        <button className="btn-primary" disabled={!!busy} onClick={() => run("send", async () => onChange(await oasisSend(record.id)))}>{busy === "send" ? "Sending…" : "Send to Oasis for review"}</button>
      )}

      {sent && (
        <div className="space-y-3" aria-live="polite">
          {replies.length === 0 && !thinking && <p className="text-sm text-slate-500">Sent as {record.ref}. Waiting for a reply…</p>}
          {replies.map((r) => (
            <div key={r.id} className={`rounded-lg p-3 text-sm ${r.isTeammate ? "bg-night-50 border border-night-100" : "bg-slate-100"}`}>
              <p className="text-xs font-medium text-slate-500 mb-1">{r.from}</p>
              <p className="whitespace-pre-wrap break-words">{r.content}</p>
            </div>
          ))}
          {thinking && <p className="text-sm text-slate-500">{status?.teammate ?? "The teammate"} is writing…</p>}
        </div>
      )}

      <div className="border-t border-slate-200 pt-4 space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium">Decision</span><Badge>{record.review_status}</Badge>
          {record.decided_by && <span className="text-slate-500">by {record.decided_by}</span>}
        </div>
        {record.decision_note && <p className="text-sm text-slate-600">{record.decision_note}</p>}
        <Field label="Note (optional)"><textarea className="field" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!!busy || blocked} onClick={() => decideAs("Approved")}>Approve</button>
          <button className="btn-quiet" disabled={!!busy} onClick={() => decideAs("Changes requested")}>Request changes</button>
          <button className="btn-quiet" disabled={!!busy} onClick={() => decideAs("Rejected")}>Reject</button>
        </div>
        {blocked && <p className="text-xs text-slate-500">Approval is off: {record.result.compliance.reason}</p>}
      </div>
    </Section>
  );
}
