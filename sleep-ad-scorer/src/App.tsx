import { useEffect, useState } from "react";
import { base44 } from "./api/base44Client";
import AccountForm from "./components/AccountForm";
import Batch from "./components/Batch";
import Guide from "./components/Guide";
import History from "./components/History";
import Results from "./components/Results";
import SleepForm from "./components/SleepForm";
import UploadZone, { type Creative } from "./components/UploadZone";
import { Alert, Field, Section } from "./components/ui";
import { score, upload, type CreativeRecord } from "./lib/api";
import { DEFAULT_CONTEXT, DEFAULT_METADATA } from "./lib/defaults";

const TABS = ["Score", "Batch", "History", "Claims guide"] as const;
type Tab = (typeof TABS)[number];

export default function App() {
  const [auth, setAuth] = useState<"checking" | "in" | "out">("checking");
  const [tab, setTab] = useState<Tab>("Score");
  const [record, setRecord] = useState<CreativeRecord | null>(null);

  useEffect(() => { base44.auth.isAuthenticated().then((ok: boolean) => setAuth(ok ? "in" : "out"), () => setAuth("out")); }, []);
  const go = (t: Tab) => { setRecord(null); setTab(t); };

  return (
    <div className="min-h-screen">
      <header className="bg-night-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-night-200" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></svg>
            <span className="font-semibold">Sleep Ad Scorer</span>
          </div>
          <nav className="flex gap-1 overflow-x-auto">
            {TABS.map((t) => (
              <button key={t} onClick={() => go(t)} aria-current={tab === t ? "page" : undefined}
                className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${tab === t ? "bg-white/15 font-medium" : "text-night-200 hover:text-white"}`}>{t}</button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {auth === "checking" && tab !== "Claims guide" ? <p className="text-sm text-slate-500">Loading…</p>
          : auth === "out" && tab !== "Claims guide" ? <SignIn />
          : record ? <Results record={record} onChange={setRecord} onBack={() => setRecord(null)} backLabel={tab === "Score" ? "Score another" : "Back"} />
          : null}
        {/* Score and Batch stay mounted so their contents survive opening a result. */}
        {auth === "in" && <div hidden={!!record || tab !== "Score"}><ScoreForm onScored={setRecord} /></div>}
        {auth === "in" && <div hidden={!!record || tab !== "Batch"}><Batch onOpen={setRecord} /></div>}
        {auth === "in" && !record && tab === "History" && <History onOpen={setRecord} />}
        {!record && tab === "Claims guide" && <Guide />}
      </main>
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 text-xs text-slate-500">Screens for common red flags. It isn't legal advice.</footer>
    </div>
  );
}

function SignIn() {
  return (
    <div className="card max-w-md mx-auto text-center space-y-4 mt-12">
      <h1 className="text-xl font-semibold">Check sleep ads before they run</h1>
      <p className="text-sm text-slate-600">Score TikTok creative and catch risky health claims.</p>
      <button className="btn-primary" onClick={() => base44.auth.redirectToLogin(window.location.href)}>Sign in</button>
    </div>
  );
}

function ScoreForm({ onScored }: { onScored: (r: CreativeRecord) => void }) {
  const [creative, setCreative] = useState<Creative>(null);
  const [context, setContext] = useState(DEFAULT_CONTEXT);
  const [metadata, setMetadata] = useState(DEFAULT_METADATA);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const missing = [!creative && "an image", !metadata.productTypeId && "a product type", !context.advertiserName.trim() && "the advertiser name"].filter((m): m is string => Boolean(m));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (missing.length || step || !creative) return;
    setError("");
    try {
      let url = creative.url;
      if (creative.file) { setStep("Uploading…"); url = await upload(creative.file).catch(() => { throw new Error("The image didn't upload. Try again."); }); }
      setStep("Scoring…");
      onScored(await score(url!, context, metadata));
      window.scrollTo(0, 0);
      setCreative(null);
      setMetadata((m) => ({ ...m, claimText: "" }));
    } catch (err) {
      setError((err as Error).message);
    } finally { setStep(""); }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <h1 className="text-2xl font-semibold">Score a sleep ad</h1>
      <div className="grid lg:grid-cols-5 gap-6 items-start">
        <div className="lg:col-span-2 lg:sticky lg:top-6 space-y-6">
          <Section title="Creative">
            <UploadZone value={creative} onChange={setCreative} />
            <Field label="Caption or voiceover transcript" hint="Most risky claims are spoken or written here.">
              <textarea className="field" rows={5} maxLength={4000} value={metadata.claimText} onChange={(e) => setMetadata({ ...metadata, claimText: e.target.value })} />
            </Field>
          </Section>
          {error && <Alert>{error}</Alert>}
          <div className="space-y-2">
            <button type="submit" className="btn-primary w-full py-3" disabled={!!missing.length || !!step}>{step || "Score this ad"}</button>
            <p className="text-xs text-slate-500 text-center" aria-live="polite">{step === "Scoring…" ? "This can take up to a minute." : missing.length ? `Add ${new Intl.ListFormat("en").format(missing)}.` : ""}</p>
          </div>
        </div>
        <div className="lg:col-span-3 space-y-6">
          <SleepForm value={metadata} onChange={setMetadata} />
          <AccountForm value={context} onChange={setContext} />
        </div>
      </div>
    </form>
  );
}
