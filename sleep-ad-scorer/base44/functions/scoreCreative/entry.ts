import { createClientFromRequest } from "npm:@base44/sdk";
import { buildPrompt, buildResult, parseInput, RESPONSE_SCHEMA } from "../../shared/scoring.ts";

const MODEL = "claude-sonnet-5";

export default async function (req: Request): Promise<Response> {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me().catch(() => null);
  if (!user) return Response.json({ error: "Sign in to score creatives." }, { status: 401 });

  const parsed = parseInput(await req.json().catch(() => null));
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });
  const { imageUrl, context, metadata, product } = parsed.input;

  let result;
  try {
    const output = await base44.integrations.Core.InvokeLLM({
      prompt: buildPrompt(context, product, metadata),
      model: MODEL,
      file_urls: [imageUrl],
      response_json_schema: RESPONSE_SCHEMA,
    });
    result = buildResult(context, product, metadata, output as any);
  } catch (err) {
    const e = err as any;
    console.error("[scoreCreative]", e?.status ?? "", e?.message ?? e);
    if (e?.status === 402 || /credit/i.test(e?.message ?? "")) return Response.json({ error: "This Base44 workspace is out of credits." }, { status: 402 });
    if (e?.status === 429) return Response.json({ error: "Too many requests. Wait a moment and try again." }, { status: 429 });
    return Response.json({ error: "Scoring failed. Check that the image opens, then try again." }, { status: 502 });
  }

  const chars = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const ref = "SLP-" + [...crypto.getRandomValues(new Uint8Array(5))].map((n) => chars[n % chars.length]).join("");
  const record = await base44.asServiceRole.entities.CreativeScore.create({
    ref,
    image_url: imageUrl,
    advertiser_name: context.advertiserName,
    product_type: product.treatment,
    condition: product.condition,
    sleep_domain: product.domain,
    regulatory_bucket: product.regulatoryBucket,
    baseline_risk: product.baselineRisk,
    context,
    metadata,
    result,
    creative_score: result.overall_creative_score,
    compliance_score: result.compliance.score,
    compliance_verdict: result.compliance.verdict,
    recommendation: result.recommendation,
    scored_by: user.full_name || "Team member",
    review_status: "Not sent",
  });
  return Response.json({ record });
}
