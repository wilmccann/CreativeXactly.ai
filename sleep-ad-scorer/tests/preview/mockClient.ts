// Local preview only: stands in for Base44 and Oasis. Scoring rules are real; AI output and replies are canned.
import { buildResult, parseInput } from "../../base44/shared/scoring.ts";
import { DIMENSION_KEYS } from "../../base44/shared/types.ts";

const rows: any[] = [];
let connected = false;
const fail = (status: number, error: string) => Promise.reject({ response: { status, data: { error } } });
const save = (r: any, patch: object) => { const n = { ...r, ...patch }; rows[rows.indexOf(r)] = n; return n; };

const functions: Record<string, (b: any) => any> = {
  scoreCreative(b) {
    const p = parseInput(b);
    if ("error" in p) return fail(400, p.error);
    const { imageUrl, context, metadata, product } = p.input;
    const result = buildResult(context, product, metadata, {
      dimensions: Object.fromEntries(DIMENSION_KEYS.map((k, i) => [k, { score: 62 + i * 5, reasoning: "Simulated reasoning for the local preview." }])),
      visible_text: "", findings: [], top_strengths: ["Simulated strength"], top_improvements: ["Simulated improvement"],
    });
    const record = { id: String(rows.length + 1), ref: `SLP-TEST${rows.length + 1}`, image_url: imageUrl, advertiser_name: context.advertiserName, product_type: product.treatment, condition: product.condition, sleep_domain: product.domain, regulatory_bucket: product.regulatoryBucket, context, metadata, result, creative_score: result.overall_creative_score, compliance_verdict: result.compliance.verdict, recommendation: result.recommendation, scored_by: "Preview", review_status: "Not sent", created_date: "" };
    rows.unshift(record);
    return { record };
  },
  oasisSetup(b) { if (b.connect) connected = true; return { hasKey: true, connected, isAdmin: true, teammate: "Sleep Ad Reviewer", room: "Sleep ad reviews" }; },
  oasisSend(b) { return { record: save(rows.find((r) => r.id === b.id), { oasis_message_id: "m", review_status: "In review" }) }; },
  oasisReplies(b) { const r = rows.find((x) => x.id === b.id); return { thinking: false, replies: [{ id: "1", from: "Sleep Ad Reviewer", isTeammate: true, content: `${r.ref}: Change. (Simulated reply for the local preview.)`, sentAt: "" }] }; },
  recordDecision(b) { return { record: save(rows.find((r) => r.id === b.id), { review_status: b.decision, decision_note: b.note, decided_by: "Preview" }), postedToOasis: true }; },
};
export const base44: any = {
  auth: { isAuthenticated: async () => true, redirectToLogin() {} },
  functions: { invoke: async (name: string, body: any) => ({ data: await functions[name](body) }) },
  integrations: { Core: { UploadFile: async () => ({ file_url: `${location.origin}/tests/preview/sample.svg` }) } },
  entities: { CreativeScore: { list: async () => [...rows] } },
};
