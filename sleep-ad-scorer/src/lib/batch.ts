import { CHOICES } from "../../base44/shared/scoring.ts";
import { SLEEP_PRODUCTS } from "../../base44/shared/sleepReference.ts";
import { DIMENSION_KEYS } from "../../base44/shared/types.ts";
import type { AdvertiserContext, SleepMetadata } from "../../base44/shared/types.ts";
import type { CreativeRecord } from "./api";
import { parseCsv, toCsv } from "./csv.ts";
import { defaultRx, DEFAULT_CONTEXT, DEFAULT_METADATA } from "./defaults.ts";

export const MAX_ROWS = 200;

/** CSV header -> field. Any other column is copied through to the results. */
const COLUMNS: Record<string, keyof AdvertiserContext | keyof SleepMetadata> = {
  advertiser_name: "advertiserName", campaign_objective: "campaignObjective", creative_style: "creativeStyle",
  has_tiktok_pixel: "hasTikTokPixel", has_product_catalog: "hasProductCatalog", active_skus: "activeSKUs", running_smart_plus: "runningSmartPlus",
  product_type: "productTypeId", product_name: "productName", fda_number: "fdaNumber", rx_or_otc: "rxOtc", evidence: "evidence",
  content_source: "contentSource", paid_partnership_label: "paidPartnershipLabel", expert_featured: "expertFeatured",
  fda_proof_uploaded: "fdaProofUploaded", targets_18_plus: "targets18Plus", ad_copy: "claimText",
};

export interface BatchItem {
  row: number;
  imageUrl: string;
  context: AdvertiserContext;
  metadata: SleepMetadata;
  source: Record<string, string>;
  warnings: string[];
  status: "pending" | "running" | "done" | "error" | "skipped";
  record?: CreativeRecord;
  error?: string;
}

const norm = (s: string) => s.toLowerCase().replace(/[–—]/g, "-").replace(/[^a-z0-9<+]+/g, "");
const header = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function readBatch(csv: string): { items: BatchItem[]; error?: string } {
  const { headers, rows } = parseCsv(csv);
  if (!rows.length) return { items: [], error: "The CSV has no data rows." };
  const imageHeader = headers.find((h) => ["image_url", "image", "url", "creative_url"].includes(header(h)));
  const typeHeader = headers.find((h) => header(h) === "product_type");
  if (!imageHeader || !typeHeader) return { items: [], error: "The CSV needs image_url and product_type columns. Download the template to see the format." };
  if (rows.length > MAX_ROWS) return { items: [], error: `The CSV has ${rows.length} rows. Split it into files of ${MAX_ROWS} or fewer.` };

  const items = rows.map((row, i): BatchItem => {
    const fields: Record<string, string> = { ...DEFAULT_CONTEXT, ...DEFAULT_METADATA };
    const warnings: string[] = [];
    let rxGiven = false;
    for (const h of headers) {
      const key = COLUMNS[header(h)];
      const raw = row[h];
      if (!key || !raw) continue;
      if (key === "productTypeId") {
        fields[key] = SLEEP_PRODUCTS.find((p) => p.id === raw || norm(p.treatment) === norm(raw))?.id ?? "";
      } else if (CHOICES[key]) {
        const match = CHOICES[key].find((c) => norm(c) === norm(raw));
        if (match) { fields[key] = match; rxGiven ||= key === "rxOtc"; }
        else warnings.push(`${h}: "${raw}" isn't an option, so "${fields[key]}" was used.`);
      } else fields[key] = raw;
    }
    const product = SLEEP_PRODUCTS.find((p) => p.id === fields.productTypeId);
    if (product && !rxGiven) fields.rxOtc = defaultRx(product);
    const imageUrl = row[imageHeader];
    const error = !/^https?:\/\//i.test(imageUrl) ? "The image URL is missing or isn't http(s)."
      : !product ? `Unknown product type: "${row[typeHeader]}".`
      : !fields.advertiserName ? "The advertiser name is missing." : undefined;
    const pick = (o: object) => Object.fromEntries(Object.keys(o).map((k) => [k, fields[k]]));
    return {
      row: i + 1, imageUrl, context: pick(DEFAULT_CONTEXT) as unknown as AdvertiserContext, metadata: pick(DEFAULT_METADATA) as unknown as SleepMetadata,
      source: row, warnings, status: error ? "skipped" : "pending", error,
    };
  });
  return { items };
}

export function resultsCsv(items: BatchItem[]): string {
  const sourceCols = [...new Set(items.flatMap((i) => Object.keys(i.source)))];
  const cols = [...sourceCols, "status", "ref", "recommendation", "creative_score", "compliance_verdict", "compliance_score", "red_flags", "signal_catalog_score", ...DIMENSION_KEYS, "top_improvements", "error"];
  return toCsv(cols, items.map((i) => {
    const r = i.record?.result;
    return {
      ...i.source, status: i.status, error: i.error ?? "",
      ...(r && {
        ref: i.record!.ref, recommendation: r.recommendation, creative_score: r.overall_creative_score,
        compliance_verdict: r.compliance.verdict, compliance_score: r.compliance.score,
        red_flags: r.compliance.findings.map((f) => `${f.id} ${f.title}`).join("; "),
        signal_catalog_score: r.signal_catalog_score,
        ...Object.fromEntries(DIMENSION_KEYS.map((k) => [k, r.dimensions[k].score])),
        top_improvements: r.top_improvements.join("; "),
      }),
    };
  }));
}

export const TEMPLATE = toCsv(
  ["creative_id", "image_url", "product_type", ...Object.keys(COLUMNS).filter((c) => c !== "product_type")],
  [
    { creative_id: "CR-001", image_url: "https://example.com/mouthpiece.jpg", product_type: "OTC anti-snoring mouthpiece / tongue-retaining device", advertiser_name: "Example Snore Co", campaign_objective: "Conversion", creative_style: "UGC", ad_copy: "Quieter nights for both of you.", fda_number: "K123456", content_source: "Brand", fda_proof_uploaded: "Yes", targets_18_plus: "Yes" },
    { creative_id: "CR-002", image_url: "https://example.com/headband.png", product_type: "Consumer neurostimulation and neurofeedback headbands", advertiser_name: "Example Headband Co", ad_copy: "This headband fixed my insomnia", content_source: "Paid or gifted creator", paid_partnership_label: "No" },
  ],
);
