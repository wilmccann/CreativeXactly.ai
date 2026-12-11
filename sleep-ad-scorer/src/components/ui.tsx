import { useId, type ReactElement, type ReactNode, cloneElement } from "react";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactElement<any> }) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      {cloneElement(children, { id, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && <p id={`${id}-hint`} className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Choice<T extends string>({ label, hint, value, options, onChange }: { label: string; hint?: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <Field label={label} hint={hint}>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </Field>
  );
}

export function Section({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="card space-y-4">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {sub && <p className="text-sm text-slate-500 mt-0.5">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

const TONES = {
  good: "bg-emerald-50 text-emerald-800 border-emerald-200",
  warn: "bg-amber-50 text-amber-900 border-amber-200",
  bad: "bg-red-50 text-red-800 border-red-200",
  info: "bg-night-50 text-night-700 border-night-200",
  plain: "bg-slate-100 text-slate-700 border-slate-200",
};
export type Tone = keyof typeof TONES;
export const toneClass = (t: Tone) => TONES[t];

const TONE_OF: Record<string, Tone> = {
  "Include in test": "good", "No flags found": "good", Approved: "good", Low: "good",
  "Hold for compliance review": "warn", "Modify before testing": "warn", "Needs review": "warn", "Changes requested": "warn", Medium: "warn",
  Exclude: "bad", "Do not run": "bad", "Fix before running": "bad", Rejected: "bad", High: "bad", "In review": "info",
};
export const toneOf = (label: string): Tone => TONE_OF[label] ?? "plain";

export function Badge({ children, tone }: { children: string; tone?: Tone }) {
  return <span className={`inline-block px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${TONES[tone ?? toneOf(children)]}`}>{children}</span>;
}

export function Alert({ tone = "bad", children }: { tone?: Tone; children: ReactNode }) {
  return <div role="alert" className={`border rounded-lg p-3 text-sm ${TONES[tone]}`}>{children}</div>;
}

export function scoreTone(n: number): Tone { return n >= 70 ? "good" : n >= 45 ? "warn" : "bad"; }
const BAR: Record<string, string> = { good: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-red-500" };
export function Bar({ value }: { value: number }) {
  return <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full ${BAR[scoreTone(value)]}`} style={{ width: `${value}%` }} /></div>;
}
