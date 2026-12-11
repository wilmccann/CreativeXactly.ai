import { RED_FLAGS } from "./sleepReference.ts";
import type { ComplianceResult, Finding, ModelOutput, SleepMetadata, SleepProduct } from "./types.ts";

const FDA_NUMBER = /^(K\d{6}|DEN\d{6}|P\d{6}(\/S\d{1,4})?)$/i;

export function isValidFdaNumber(value: string): boolean {
  return FDA_NUMBER.test(value.trim());
}

/** A product counts as an authorized device if its type is one, or it has its own FDA number. */
export function isAuthorizedDevice(product: SleepProduct, meta: SleepMetadata): boolean {
  return product.kind === "device" || (product.kind === "wellness" && isValidFdaNumber(meta.fdaNumber));
}

/** Rx or OTC when the spreadsheet settles it; null for "OTC or Rx", "Per clearance" or blank. */
export function settledRx(product: SleepProduct): "Rx" | "OTC" | null {
  if (product.rxOtc === "Rx") return "Rx";
  return /^OTC(?! or )/.test(product.rxOtc) ? "OTC" : null;
}

function isRx(product: SleepProduct, meta: SleepMetadata): boolean {
  const settled = settledRx(product);
  if (settled) return settled === "Rx";
  // Not settled by the product type: go by what the person entered.
  return isAuthorizedDevice(product, meta) && meta.rxOtc === "Rx";
}

/** The spreadsheet's "Applies to" column, as code. */
export function flagApplies(id: string, product: SleepProduct, meta: SleepMetadata): boolean {
  const device = isAuthorizedDevice(product, meta);
  switch (id) {
    case "RF01": return product.kind === "wellness" && !device;
    case "RF02":
    case "RF14":
    case "RF18": return device;
    // PMA devices and drugs really are FDA approved; nothing else is.
    case "RF03": return product.kind !== "rx_drug" && product.fdaPathway !== "PMA";
    case "RF11": return meta.contentSource !== "Brand" || /\bcode\s+[A-Z]*\d|affiliate|#?gifted/i.test(meta.claimText);
    case "RF13": return isRx(product, meta);
    case "RF15": return product.kind === "supplement";
    case "RF19": return device;
    default: return RED_FLAGS.some((f) => f.id === id);
  }
}

const DISEASE = "(?:insomnia|(?:sleep )?apnea|osa|anxiety|depression|restless legs?|rls|narcolepsy|ptsd|tinnitus)";
const PATTERNS: Record<string, RegExp[]> = {
  RF01: [
    new RegExp(`\\b(?:treat|cure|fix|heal|reliev|eliminat|stop)\\w*\\b[^.!?\\n]{0,40}\\b${DISEASE}\\b`, "i"),
    new RegExp(`\\b${DISEASE}\\b[^.!?\\n]{0,20}\\b(?:gone|cured|fixed|relief)\\b`, "i"),
  ],
  RF03: [/\bFDA[\s-]*(?:approved|certified)\b/i],
  RF04: [/\bFDA[\s-]*(?:registered|listed)\b/i],
  RF05: [
    /\b(?:replaces?|instead of|ditch|throw (?:away|out)|no more|toss|goodbye to)\b[^.!?\n]{0,30}\b(?:cpap|medications?|meds|pills?|doctors?|prescriptions?)\b/i,
    /\bcpap (?:alternative|replacement)\b/i,
    /\bworks like a?\s*(?:nasal pillow )?cpap\b/i,
  ],
  RF06: [
    new RegExp(`\\b(?:find out if you have|know if you have|detects?|diagnos\\w+|told me i have)\\b[^.!?\\n]{0,30}\\b(?:${DISEASE}|parkinson)`, "i"),
    /\bdiagnose yourself\b|\bno doctor needed\b/i,
  ],
  RF07: [
    /\b\d+(?:\.\d+)?\s*(?:%|percent)\s*(?:more|less|better|faster|deeper|fewer|increase|reduction|improvement)/i,
    /\b(?:\d+(?:\.\d+)?\s*(?:x|times))\s*(?:faster|better|deeper|more|longer)\b/i,
    /\b(?:fall asleep|asleep)\b[^.!?\n]{0,15}\bin (?:just |under |only )?\d+\s*(?:min|sec)/i,
  ],
  RF08: [/\bclinically[\s-]*(?:proven|tested|shown)\b/i, /\bstud(?:y|ies) (?:show|prove)/i, /\bscience[\s-]*backed\b/i, /\bdoctor[\s-]*(?:recommended|approved)\b/i],
  RF09: [/\bbetter than\b/i, /\bwhen nothing else (?:did|works|worked)\b/i, /\bsleep tonight\b/i],
  RF10: [/\b\d[\d,]*\+?\s*(?:five|5)[\s-]*star\b/i, /\bwent from \d+\s*hours?\b[^.!?\n]{0,30}\bto \d+/i],
  RF15: [new RegExp(`\\b${DISEASE}\\b`, "i")],
  RF16: [/\b(?:no|zero) side effects\b/i, /\b100% safe\b|\btotally safe\b|\bsafe for everyone\b/i, /\bnon[\s-]*habit[\s-]*forming\b|\bnot habit[\s-]*forming\b/i],
};
/** RF02 for cleared devices whose spreadsheet row rules out specific conditions. */
const BEYOND_INDICATION: Record<string, RegExp> = {
  "otc-anti-snoring-mouthpiece-tongue-retaining-device": /\b(?:(?:sleep )?apnea|osa|breathing pauses?)\b/i,
  "night-guards-occlusal-splints": /\b(?:tmj|headaches?|migraines?|snoring|(?:sleep )?apnea)\b/i,
  "phrenic-nerve-stimulation-implant": /\bobstructive sleep apnea\b|\bosa\b/i,
};
const RX_QUALIFIER = /\b(?:rx only|prescription|ask your (?:doctor|dentist|physician|provider)|talk to (?:your|a) (?:doctor|dentist|physician|provider))\b/i;
const NEGATION = /\b(?:not|doesn['’]?t|does not|isn['’]?t|never|won['’]?t)\s+(?:\w+\s+){0,3}$/i;

function unnegated(text: string, m: RegExpExecArray | null): m is RegExpExecArray {
  return Boolean(m) && !NEGATION.test(text.slice(Math.max(0, m!.index - 40), m!.index));
}

/** First match that isn't obviously negated ("does not treat insomnia"). */
function matchText(id: string, text: string): string | null {
  for (const pattern of PATTERNS[id] ?? []) {
    const m = pattern.exec(text);
    if (!m) continue;
    const negatable = id === "RF01" || id === "RF15" || id === "RF06";
    if (negatable && !unnegated(text, m)) continue;
    return m[0].trim();
  }
  return null;
}

function makeFinding(id: string, evidence: string, explanation: string, source: Finding["source"], risk?: Finding["risk"]): Finding {
  const flag = RED_FLAGS.find((f) => f.id === id)!;
  return {
    id,
    title: flag.title,
    risk: risk ?? (flag.risk === "High" ? "High" : "Medium"),
    evidence,
    explanation,
    legalBasis: flag.legalBasis,
    saferAlternative: flag.saferAlternative,
    source,
  };
}

/** With a product-specific RCT, efficacy claims need confirming rather than removing. */
function efficacyRisk(id: string, meta: SleepMetadata): Finding["risk"] | undefined {
  return (id === "RF07" || id === "RF08") && meta.evidence === "Product-specific RCT" ? "Medium" : undefined;
}

export function ruleFindings(product: SleepProduct, meta: SleepMetadata, visibleText: string): Finding[] {
  const text = `${meta.claimText}\n${visibleText}`;
  const found: Finding[] = [];
  const add = (id: string, evidence: string, why: string) => {
    if (flagApplies(id, product, meta)) found.push(makeFinding(id, evidence, why, "rule", efficacyRisk(id, meta)));
  };

  for (const id of Object.keys(PATTERNS)) {
    const hit = matchText(id, text);
    if (hit) add(id, hit, "This wording matches a red-flag phrase.");
  }
  const beyond = BEYOND_INDICATION[product.id]?.exec(text) ?? null;
  if (unnegated(text, beyond)) add("RF02", beyond[0], `This product is limited to: ${product.authorizedScope}.`);
  if (meta.contentSource === "Paid or gifted creator" && meta.paidPartnershipLabel !== "Yes") {
    add("RF11", `Paid partnership label: ${meta.paidPartnershipLabel}`, "Paid or gifted creator content needs a clear disclosure.");
  }
  if (meta.expertFeatured === "Unverified") {
    add("RF12", "Expert credentials: Unverified", "An expert appears, but their credentials haven't been verified.");
  }
  if (product.kind === "device" && product.fdaPathway !== "PMA" && meta.fdaNumber.trim() && !isValidFdaNumber(meta.fdaNumber)) {
    add("RF18", meta.fdaNumber, "The FDA number isn't in a K, DEN or P format, so the clearance can't be confirmed.");
  }
  if (!RX_QUALIFIER.test(text)) {
    add("RF13", "No Rx statement found", "This product needs a prescription, but the ad copy doesn't say so.");
  }
  const missing = [
    meta.fdaProofUploaded !== "Yes" && "FDA proof uploaded to TikTok",
    meta.targets18Plus !== "Yes" && "18+ targeting",
  ].filter(Boolean);
  if (missing.length) add("RF19", `Not confirmed: ${missing.join(", ")}`, "TikTok needs both for medical-device ads.");
  return found;
}

/** Keeps only model findings that name a real red flag, apply to this product and quote evidence. */
export function modelFindings(product: SleepProduct, meta: SleepMetadata, output: ModelOutput): Finding[] {
  // RF13 and RF19 depend on the form, not on what the model sees.
  const codeOnly = new Set(["RF13", "RF19"]);
  return (Array.isArray(output.findings) ? output.findings : []).flatMap((f) => {
    const id = String(f?.flag_id ?? "").toUpperCase().trim();
    const evidence = String(f?.evidence ?? "").trim();
    if (!RED_FLAGS.some((r) => r.id === id) || codeOnly.has(id) || !evidence) return [];
    if (!flagApplies(id, product, meta)) return [];
    return [makeFinding(id, evidence.slice(0, 300), String(f?.explanation ?? "").slice(0, 500), "ai", efficacyRisk(id, meta))];
  });
}

export function mergeFindings(rules: Finding[], model: Finding[]): Finding[] {
  const byId = new Map<string, Finding>();
  for (const f of [...rules, ...model]) {
    const existing = byId.get(f.id);
    if (!existing) byId.set(f.id, { ...f });
    else if (existing.source !== f.source) {
      existing.source = "both";
      if (f.explanation) existing.explanation = f.explanation;
      // Keep the longer quote when one contains the other.
      const [a, b] = [existing.evidence.toLowerCase(), f.evidence.toLowerCase().replace(/^["“]|["”]$/g, "")];
      if (b.includes(a)) existing.evidence = f.evidence;
      else if (!a.includes(b)) existing.evidence = `${existing.evidence}; ${f.evidence}`;
    }
  }
  return [...byId.values()].sort((a, b) => (a.risk === b.risk ? a.id.localeCompare(b.id) : a.risk === "High" ? -1 : 1));
}

export function checkCompliance(product: SleepProduct, meta: SleepMetadata, output: ModelOutput): ComplianceResult {
  const visibleText = String(output.visible_text ?? "");
  const findings = mergeFindings(ruleFindings(product, meta, visibleText), modelFindings(product, meta, output));
  const high = findings.filter((f) => f.risk === "High").length;
  const medium = findings.length - high;
  const notes: string[] = [];
  if (!meta.claimText.trim()) notes.push("No caption or transcript was given, so only what's visible in the image was checked.");
  if (product.kind === "device" && !meta.fdaNumber.trim()) notes.push("No FDA number was given, so the clearance wasn't confirmed.");
  if (product.clearedScope && isValidFdaNumber(meta.fdaNumber)) notes.push(`With its own clearance, this product may claim: ${product.clearedScope}.`);

  const score = Math.max(0, 100 - high * 30 - medium * 12);
  if (product.kind === "rx_drug") {
    return { score: 0, verdict: "Do not run", reason: "TikTok doesn't allow ads for prescription drugs.", findings, notes };
  }
  if (product.kind === "unauthorized") {
    return { score: 0, verdict: "Do not run", reason: "No consumer product is known to be FDA-authorized for this claim.", findings, notes };
  }
  if (high) return { score, verdict: "Fix before running", reason: `${high} high-risk ${high === 1 ? "claim needs" : "claims need"} fixing.`, findings, notes };
  if (medium) return { score, verdict: "Needs review", reason: `${medium} medium-risk ${medium === 1 ? "item needs" : "items need"} a person to check.`, findings, notes };
  if (product.baselineRisk === "High") {
    return { score, verdict: "Needs review", reason: "Nothing was flagged, but this product type is high risk, so a person should check it.", findings, notes };
  }
  return { score, verdict: "No flags found", reason: "None of the 19 red flags matched.", findings, notes };
}
