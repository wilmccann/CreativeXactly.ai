import { CHOICES } from "../../base44/shared/scoring.ts";
import type { AdvertiserContext } from "../../base44/shared/types.ts";
import { Choice, Field, Section } from "./ui";

export default function AccountForm({ value, onChange }: { value: AdvertiserContext; onChange: (c: AdvertiserContext) => void }) {
  const set = <K extends keyof AdvertiserContext>(k: K, v: AdvertiserContext[K]) => onChange({ ...value, [k]: v });
  const opts = (k: string) => CHOICES[k] as any;
  return (
    <Section title="Advertiser and account" sub="Sets the signal and catalog score.">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Advertiser name"><input className="field" maxLength={120} value={value.advertiserName} onChange={(e) => set("advertiserName", e.target.value)} /></Field>
        <Choice label="Campaign objective" value={value.campaignObjective} options={opts("campaignObjective")} onChange={(v) => set("campaignObjective", v)} />
        <Choice label="Creative style" value={value.creativeStyle} options={opts("creativeStyle")} onChange={(v) => set("creativeStyle", v)} />
        <Choice label="TikTok Pixel installed?" value={value.hasTikTokPixel} options={opts("hasTikTokPixel")} onChange={(v) => set("hasTikTokPixel", v)} />
        <Choice label="Product catalog feed?" value={value.hasProductCatalog} options={opts("hasProductCatalog")} onChange={(v) => set("hasProductCatalog", v)} />
        <Choice label="Active SKUs" value={value.activeSKUs} options={opts("activeSKUs")} onChange={(v) => set("activeSKUs", v)} />
        <Choice label="Running Smart+ campaigns?" value={value.runningSmartPlus} options={opts("runningSmartPlus")} onChange={(v) => set("runningSmartPlus", v)} />
      </div>
    </Section>
  );
}
