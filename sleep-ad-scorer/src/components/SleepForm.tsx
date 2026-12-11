import { isValidFdaNumber } from "../../base44/shared/compliance.ts";
import { CHOICES } from "../../base44/shared/scoring.ts";
import { SLEEP_PRODUCTS } from "../../base44/shared/sleepReference.ts";
import type { SleepMetadata } from "../../base44/shared/types.ts";
import { defaultRx } from "../lib/defaults";
import { Badge, Choice, Field, Section } from "./ui";

const DOMAINS = [...new Set(SLEEP_PRODUCTS.map((p) => p.domain))];

export default function SleepForm({ value, onChange }: { value: SleepMetadata; onChange: (m: SleepMetadata) => void }) {
  const set = <K extends keyof SleepMetadata>(k: K, v: SleepMetadata[K]) => onChange({ ...value, [k]: v });
  const opts = (k: string) => CHOICES[k] as any;
  const product = SLEEP_PRODUCTS.find((p) => p.id === value.productTypeId);
  const regulated = product && (product.kind === "device" || product.clearedScope);
  const badNumber = value.fdaNumber.trim() && !isValidFdaNumber(value.fdaNumber);

  return (
    <>
      <Section title="Sleep product" sub="Sets which claims the ad may make.">
        <Field label="Condition and product type">
          <select className="field" value={value.productTypeId} onChange={(e) => {
            const p = SLEEP_PRODUCTS.find((x) => x.id === e.target.value);
            onChange({ ...value, productTypeId: e.target.value, rxOtc: p ? defaultRx(p) : "Unsure", fdaNumber: "" });
          }}>
            <option value="">Choose one</option>
            {DOMAINS.map((d) => (
              <optgroup key={d} label={d}>
                {SLEEP_PRODUCTS.filter((p) => p.domain === d).map((p) => <option key={p.id} value={p.id}>{p.condition}: {p.treatment}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>

        {product && (
          <div className="rounded-lg bg-night-50 border border-night-100 p-4 text-sm space-y-3">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="font-medium">{product.regulatoryBucket}</span>
              <Badge tone={product.baselineRisk === "High" ? "bad" : product.baselineRisk === "Medium" ? "warn" : "good"}>{`${product.baselineRisk} baseline risk`}</Badge>
            </div>
            <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
              <Info term="May claim" text={product.authorizedScope || "Nothing verified"} />
              <Info term="Goes too far" text={product.exceedingClaims} />
              <Info term="How it works" text={product.howItWorks} />
              <Info term="Reviewer notes" text={product.reviewNotes} />
            </dl>
            <p className="text-xs text-slate-600">
              {[product.fdaPathway, product.deviceClass, product.regulation, product.productCode && `Product code ${product.productCode}`, product.exampleAuthorization && `Example: ${product.exampleAuthorization}`].filter(Boolean).join(" · ")}
            </p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Product name"><input className="field" maxLength={120} value={value.productName} onChange={(e) => set("productName", e.target.value)} /></Field>
          {regulated && (
            <Field label="FDA number" hint={badNumber ? "That doesn't look like a K, DEN or P number." : "510(k), De Novo or PMA, such as K191716"}>
              <input className="field" maxLength={20} value={value.fdaNumber} onChange={(e) => set("fdaNumber", e.target.value)} />
            </Field>
          )}
          {product && defaultRx(product) === "Unsure" && product.kind === "device" && <Choice label="Prescription or over the counter?" value={value.rxOtc} options={opts("rxOtc")} onChange={(v) => set("rxOtc", v)} />}
          <Choice label="Evidence behind the claims" value={value.evidence} options={opts("evidence")} onChange={(v) => set("evidence", v)} hint="RCT: a randomized controlled trial of this product" />
        </div>
      </Section>

      <Section title="Disclosures and targeting">
        <div className="grid sm:grid-cols-2 gap-4">
          <Choice label="Who made the content?" value={value.contentSource} options={opts("contentSource")} onChange={(v) => set("contentSource", v)} />
          {value.contentSource === "Paid or gifted creator" && <Choice label="Paid partnership label on?" value={value.paidPartnershipLabel} options={opts("paidPartnershipLabel")} onChange={(v) => set("paidPartnershipLabel", v)} />}
          <Choice label="Expert shown (credentials)" value={value.expertFeatured} options={opts("expertFeatured")} onChange={(v) => set("expertFeatured", v)} />
          {regulated && <Choice label="FDA proof uploaded to TikTok?" value={value.fdaProofUploaded} options={opts("fdaProofUploaded")} onChange={(v) => set("fdaProofUploaded", v)} />}
          <Choice label="Targeting limited to 18+?" value={value.targets18Plus} options={opts("targets18Plus")} onChange={(v) => set("targets18Plus", v)} />
        </div>
      </Section>
    </>
  );
}

function Info({ term, text }: { term: string; text: string }) {
  return <div><dt className="text-xs font-medium text-slate-500">{term}</dt><dd className="text-slate-800">{text}</dd></div>;
}
