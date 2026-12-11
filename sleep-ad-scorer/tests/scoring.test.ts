import { describe, expect, it } from "vitest";
import { checkCompliance, flagApplies, isValidFdaNumber } from "../base44/shared/compliance.ts";
import { buildResult, findProduct, parseInput, recommend } from "../base44/shared/scoring.ts";
import { RED_FLAGS, SLEEP_PRODUCTS } from "../base44/shared/sleepReference.ts";
import { DIMENSION_KEYS } from "../base44/shared/types.ts";
import type { AdvertiserContext, ModelOutput, SleepMetadata } from "../base44/shared/types.ts";

const P = {
  mouthpiece: "otc-anti-snoring-mouthpiece-tongue-retaining-device",
  headband: "consumer-neurostimulation-and-neurofeedback-headbands",
  cpap: "pap-therapy-cpap-apap-bipap",
  implant: "hypoglossal-nerve-stimulation-implant",
  pillow: "anti-snore-pillows-wedges-positional-wearables",
  sound: "sound-machines-and-sleep-earbuds",
  drug: "rx-hypnotics-incl-orexin-receptor-antagonists",
  rbd: "detection-and-risk-screening",
  gummies: "melatonin-magnesium-botanical-blends",
};
const meta = (over: Partial<SleepMetadata> = {}): SleepMetadata => ({
  productTypeId: P.sound, productName: "", fdaNumber: "", rxOtc: "OTC", evidence: "None", contentSource: "Brand",
  paidPartnershipLabel: "No", expertFeatured: "None", fdaProofUploaded: "Yes", targets18Plus: "Yes", claimText: "", ...over,
});
const check = (id: string, over: Partial<SleepMetadata> = {}, out: ModelOutput = {}) => checkCompliance(findProduct(id)!, meta({ productTypeId: id, ...over }), out);
const ids = (id: string, over: Partial<SleepMetadata> = {}, out: ModelOutput = {}) => check(id, over, out).findings.map((f) => f.id);

describe("reference data", () => {
  it("has every row of the spreadsheet", () => {
    expect(SLEEP_PRODUCTS).toHaveLength(26);
    expect(RED_FLAGS).toHaveLength(19);
    for (const id of Object.values(P)) expect(findProduct(id), id).toBeTruthy();
  });
});

describe("text red flags", () => {
  it.each([
    [P.headband, "This headband fixed my insomnia", "RF01"],
    [P.mouthpiece, "The first FDA-approved sleep device", "RF03"],
    [P.sound, "FDA registered so you know it's safe", "RF04"],
    [P.mouthpiece, "Throw away your CPAP", "RF05"],
    [P.sound, "My ring told me I have sleep apnea", "RF06"],
    [P.sound, "Fall asleep 2x faster", "RF07"],
    [P.sound, "47% more deep sleep", "RF07"],
    [P.sound, "Clinically proven to improve sleep", "RF08"],
    [P.sound, "Get it and sleep tonight!", "RF09"],
    [P.sound, "I went from 3 hours of sleep to 8", "RF10"],
    [P.gummies, "These gummies cured my insomnia", "RF15"],
    [P.sound, "Zero side effects, totally safe", "RF16"],
  ])("%s: %s -> %s", (id, claimText, flag) => expect(ids(id, { claimText })).toContain(flag));

  it("leaves the spreadsheet's safer wording alone", () => {
    expect(ids(P.headband, { claimText: "Helps me wind down before bed" })).toEqual([]);
    expect(ids(P.gummies, { claimText: "Supports occasional sleeplessness" })).toEqual([]);
  });
  it("ignores negated claims", () => expect(ids(P.headband, { claimText: "It does not treat insomnia" })).not.toContain("RF01"));
  it("finds claims the model read off the image", () => expect(ids(P.sound, {}, { visible_text: "FDA certified" })).toContain("RF03"));
});

describe("which flags apply", () => {
  it("lets PMA devices say FDA approved", () => expect(ids(P.implant, { claimText: "FDA-approved. Ask your doctor." })).not.toContain("RF03"));
  it("doesn't call a cleared device's condition a wellness claim", () => expect(ids(P.cpap, { claimText: "Treats sleep apnea. Rx only." })).not.toContain("RF01"));
  it("treats a pillow as wellness until it has an FDA number", () => {
    const p = findProduct(P.pillow)!;
    expect(flagApplies("RF01", p, meta())).toBe(true);
    expect(flagApplies("RF01", p, meta({ fdaNumber: "K123456" }))).toBe(false);
    expect(p.authorizedScope).toMatch(/comfort/i);
  });
  it("accepts K, DEN and P numbers only", () => {
    for (const n of ["K191716", "DEN200033", "P130008", "P130008/S090"]) expect(isValidFdaNumber(n)).toBe(true);
    for (const n of ["", "191716", "K12"]) expect(isValidFdaNumber(n)).toBe(false);
  });
});

describe("claims beyond a device's indication", () => {
  it("catches a snoring mouthpiece drifting into sleep apnea", () => {
    expect(ids(P.mouthpiece, { claimText: "Fixes sleep apnea" })).toContain("RF02");
    expect(ids(P.mouthpiece, { claimText: "Not for sleep apnea. Reduces snoring." })).not.toContain("RF02");
    expect(ids(P.cpap, { claimText: "Treats sleep apnea. Rx only." })).not.toContain("RF02");
  });
});

describe("form red flags", () => {
  it("wants an Rx statement on Rx devices only", () => {
    expect(ids(P.cpap, { claimText: "Order today" })).toContain("RF13");
    expect(ids(P.cpap, { claimText: "Rx only" })).not.toContain("RF13");
    expect(ids(P.mouthpiece, { claimText: "Order today" })).not.toContain("RF13");
  });
  it("wants TikTok proof for devices only", () => {
    expect(ids(P.mouthpiece, { fdaProofUploaded: "Unsure" })).toContain("RF19");
    expect(ids(P.sound, { fdaProofUploaded: "Unsure" })).not.toContain("RF19");
  });
  it("wants disclosure on paid creator content", () => {
    expect(ids(P.sound, { contentSource: "Paid or gifted creator" })).toContain("RF11");
    expect(ids(P.sound, { contentSource: "Paid or gifted creator", paidPartnershipLabel: "Yes" })).not.toContain("RF11");
  });
  it("softens efficacy claims when there's a product-specific RCT", () => {
    const f = check(P.sound, { claimText: "Clinically proven", evidence: "Product-specific RCT" }).findings[0];
    expect([f.id, f.risk]).toEqual(["RF08", "Medium"]);
  });
});

describe("model findings are untrusted", () => {
  it("drops unknown ids, missing evidence and flags that don't apply", () => {
    expect(ids(P.sound, {}, { findings: [{ flag_id: "RF99", evidence: "x" }, { flag_id: "RF09", evidence: "" }, { flag_id: "RF15", evidence: "x" }, { flag_id: "RF19", evidence: "x" }] })).toEqual([]);
  });
  it("merges with rule findings", () => {
    const f = check(P.sound, { claimText: "Clinically proven" }, { findings: [{ flag_id: "rf08", evidence: "badge", explanation: "why" }] }).findings;
    expect(f).toHaveLength(1);
    expect(f[0].source).toBe("both");
    expect(f[0].evidence).toBe("Clinically proven; badge");
  });
  it("doesn't repeat a quote both found", () => {
    const f = check(P.sound, { claimText: "Throw away your CPAP" }, { findings: [{ flag_id: "RF05", evidence: '"Throw away your CPAP"', explanation: "why" }] }).findings;
    expect(f[0].evidence).toBe('"Throw away your CPAP"');
  });
});

describe("verdicts", () => {
  it("blocks Rx drugs and unauthorized detection outright", () => {
    expect(check(P.drug).verdict).toBe("Do not run");
    expect(check(P.rbd).verdict).toBe("Do not run");
  });
  it("grades the rest", () => {
    expect(check(P.sound, { claimText: "Throw away your CPAP" }).verdict).toBe("Fix before running");
    expect(check(P.sound, { claimText: "Better than silence" }).verdict).toBe("Needs review");
    expect(check(P.headband).verdict).toBe("Needs review");
    expect(check(P.sound).verdict).toBe("No flags found");
  });
  it("never lets compliance raise a recommendation", () => {
    expect(recommend(95, "Do not run")).toBe("Exclude");
    expect(recommend(95, "Fix before running")).toBe("Modify before testing");
    expect(recommend(95, "Needs review")).toBe("Hold for compliance review");
    expect(recommend(70, "No flags found")).toBe("Include in test");
    expect(recommend(69, "Needs review")).toBe("Modify before testing");
    expect(recommend(44, "No flags found")).toBe("Exclude");
  });
});

describe("buildResult and parseInput", () => {
  const context: AdvertiserContext = { advertiserName: "Acme", campaignObjective: "Conversion", creativeStyle: "UGC", hasTikTokPixel: "Yes", hasProductCatalog: "Yes", activeSKUs: "1000+", runningSmartPlus: "Yes" };
  const dimensions = Object.fromEntries(DIMENSION_KEYS.map((k, i) => [k, { score: 60 + i * 5, reasoning: "r" }]));
  it("averages the dimensions itself", () => {
    const r = buildResult(context, findProduct(P.sound)!, meta(), { dimensions, findings: [] });
    expect(r.overall_creative_score).toBe(75);
    expect(r.signal_catalog_score).toBe(100);
    expect(r.recommendation).toBe("Include in test");
  });
  it("fails rather than scoring a missing dimension as zero", () => {
    expect(() => buildResult(context, findProduct(P.sound)!, meta(), { dimensions: {} })).toThrow(/vertical_format_fit/);
  });
  it("validates requests", () => {
    const ok = parseInput({ imageUrl: "https://example.com/a.png", context, metadata: meta() });
    expect("input" in ok).toBe(true);
    expect(parseInput({ imageUrl: "javascript:alert(1)", context, metadata: meta() })).toHaveProperty("error");
    expect(parseInput({ imageUrl: "https://example.com/a.png", context, metadata: meta({ productTypeId: "nope" }) })).toHaveProperty("error");
    expect(parseInput(null)).toHaveProperty("error");
  });
});

describe("Oasis messages", async () => {
  const { cleanKey, repliesFor, reviewMessage } = await import("../base44/shared/oasis.ts");
  it("cleans pasted keys", () => {
    expect(cleanKey("  abc123\n")).toBe("abc123");
    expect(cleanKey('"abc123"')).toBe("abc123");
    expect(cleanKey(" ' abc123 ' ")).toBe("abc123");
    expect(cleanKey("  ")).toBeUndefined();
    expect(cleanKey(undefined)).toBeUndefined();
  });
  it("keeps only the messages about one creative", () => {
    const msgs = [
      { id: "root", content: "SLP-AAAAA: please review", sent_at: "1" },
      { id: "c", content: "in thread", thread_root_message_id: "root", sender_type: "human", sent_at: "4" },
      { id: "b", content: "**SLP-AAAAA** change it", sender_type: "agent", sent_at: "3" },
      { id: "x", content: "SLP-BBBBB approve", sender_type: "agent", sent_at: "2" },
      { id: "y", content: "", thread_root_message_id: "root" },
    ];
    expect(repliesFor(msgs, "root", "SLP-AAAAA", "a").map((r) => [r.id, r.isTeammate])).toEqual([["b", true], ["c", false]]);
    expect(repliesFor(undefined as any, "root", "SLP-AAAAA", "a")).toEqual([]);
  });
  it("includes the allowed claims and red flags", () => {
    const product = findProduct(P.cpap)!;
    const compliance = check(P.cpap, { claimText: "Cures it! FDA-approved" });
    const text = reviewMessage("SLP-AAAAA", "Acme", product, meta(), { compliance, overall_creative_score: 70, visible_text: "" } as any, "https://example.com/a.png");
    expect(text).toContain(product.authorizedScope);
    expect(text).toContain("RF03");
  });
});
