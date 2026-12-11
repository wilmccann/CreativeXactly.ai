import { createClientFromRequest } from "npm:@base44/sdk";
import { secrets } from "base44:runtime";
import { cleanKey, oasis, OasisError, reviewMessage } from "../../shared/oasis.ts";
import { findProduct } from "../../shared/scoring.ts";

export default async function (req: Request): Promise<Response> {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me().catch(() => null);
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const { id } = await req.json().catch(() => ({}));
  const db = base44.asServiceRole.entities;
  const rec: any = id ? await db.CreativeScore.get(id).catch(() => null) : null;
  if (!rec) return Response.json({ error: "That creative can't be found." }, { status: 404 });
  if (rec.oasis_message_id) return Response.json({ record: rec });

  const key = cleanKey(secrets.get("OASIS_API_KEY"));
  const [config] = await db.OasisConfig.list();
  if (!key || !config) return Response.json({ error: "Connect Oasis first." }, { status: 400 });
  const product = findProduct(rec.metadata.productTypeId);
  if (!product) return Response.json({ error: "This creative's product type no longer exists." }, { status: 400 });

  try {
    const message = await oasis(key, "POST", `/rooms/${config.room_id}/messages`, {
      content: reviewMessage(rec.ref, rec.advertiser_name, product, rec.metadata, rec.result, rec.image_url),
      mentions: [config.agent_id],
      idempotency_key: `creative-${rec.id}`,
    });
    const record = await db.CreativeScore.update(rec.id, {
      oasis_room_id: config.room_id,
      oasis_message_id: message.id,
      oasis_sent_at: message.sent_at ?? new Date().toISOString(),
      ...(rec.review_status === "Not sent" ? { review_status: "In review" } : {}),
    });
    return Response.json({ record });
  } catch (err) {
    console.error("[oasisSend]", (err as Error).message);
    return Response.json({ error: err instanceof OasisError ? err.message : "Couldn't send to Oasis. Try again." }, { status: 502 });
  }
}
