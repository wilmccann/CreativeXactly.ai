// Plain TypeScript with no Base44 imports, so the core logic stays portable.
export type ProductKind = "device" | "wellness" | "rx_drug" | "supplement" | "unauthorized";
export type Risk = "High" | "Medium" | "Low";

export interface SleepProduct {
  id: string;
  domain: string;
  condition: string;
  treatment: string;
  howItWorks: string;
  examples: string;
  kind: ProductKind;
  regulatoryBucket: string;
  baselineRisk: string;
  reviewNotes: string;
  fdaPathway: string;
  deviceClass: string;
  regulation: string;
  productCode: string;
  rxOtc: string;
  exampleAuthorization: string;
  authorizedScope: string;
  /** Scope that applies only once the product's own FDA number is given. */
  clearedScope: string;
  exceedingClaims: string;
  policedBy: string;
}

export interface RedFlag {
  id: string;
  title: string;
  detect: string;
  example: string;
  appliesTo: string;
  risk: string;
  legalBasis: string;
  precedent: string;
  saferAlternative: string;
}

/** Account details carried over from the original scorer. */
export interface AdvertiserContext {
  advertiserName: string;
  campaignObjective: "Awareness" | "Consideration" | "Conversion";
  creativeStyle: "UGC" | "Studio-produced" | "Influencer" | "Static graphic" | "Mixed";
  hasTikTokPixel: "Yes" | "No" | "Unsure";
  hasProductCatalog: "Yes" | "No" | "In progress";
  activeSKUs: "<10" | "10–100" | "100–1000" | "1000+";
  runningSmartPlus: "Yes" | "No";
}

/** Sleep-specific details, taken from the spreadsheet's columns and red flags. */
export interface SleepMetadata {
  productTypeId: string;
  productName: string;
  /** 510(k), De Novo or PMA number, e.g. K191716, DEN200033, P130008. */
  fdaNumber: string;
  rxOtc: "Rx" | "OTC" | "Unsure";
  evidence: "Product-specific RCT" | "Other study" | "None" | "Unsure";
  contentSource: "Brand" | "Paid or gifted creator" | "Unpaid customer";
  paidPartnershipLabel: "Yes" | "No" | "Unsure";
  expertFeatured: "None" | "Verified" | "Unverified";
  fdaProofUploaded: "Yes" | "No" | "Unsure";
  targets18Plus: "Yes" | "No" | "Unsure";
  /** Caption, on-screen copy or voiceover transcript. */
  claimText: string;
}

export const DIMENSION_KEYS = [
  "vertical_format_fit",
  "hook_strength",
  "native_feel",
  "sound_on_viability",
  "text_overlay_quality",
  "human_presence",
  "cta_clarity",
] as const;
export type DimensionKey = (typeof DIMENSION_KEYS)[number];
export interface DimensionScore { score: number; reasoning: string }

/** What the model returns. Everything in it is treated as untrusted input. */
export interface ModelOutput {
  dimensions?: Partial<Record<DimensionKey, Partial<DimensionScore>>>;
  visible_text?: string;
  findings?: { flag_id?: string; evidence?: string; explanation?: string }[];
  top_strengths?: string[];
  top_improvements?: string[];
}

export interface Finding {
  id: string;
  title: string;
  risk: "High" | "Medium";
  evidence: string;
  explanation: string;
  legalBasis: string;
  saferAlternative: string;
  /** "rule" = found by code; "ai" = found by the model; "both". */
  source: "rule" | "ai" | "both";
}

export type ComplianceVerdict = "Do not run" | "Fix before running" | "Needs review" | "No flags found";
export type Recommendation = "Include in test" | "Hold for compliance review" | "Modify before testing" | "Exclude";

export interface ComplianceResult {
  score: number;
  verdict: ComplianceVerdict;
  reason: string;
  findings: Finding[];
  notes: string[];
}

export interface ScoreResult {
  overall_creative_score: number;
  dimensions: Record<DimensionKey, DimensionScore>;
  signal_catalog_score: number;
  signal_reasoning: string;
  compliance: ComplianceResult;
  recommendation: Recommendation;
  top_strengths: string[];
  top_improvements: string[];
  visible_text: string;
}
