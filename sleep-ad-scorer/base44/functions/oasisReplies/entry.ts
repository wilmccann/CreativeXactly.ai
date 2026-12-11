import { createClientFromRequest } from "npm:@base44/sdk";
import { secrets } from "base44:runtime";
import { oasis, OasisError, repliesFor } from "../../shared/oasis.ts";

export default async function (req: Request): Promise<Response> {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me().catch(() => null);
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const { id } = await req.json().catch(() => ({}));
  const db = base44.asServiceRole.entities;
  const rec: any = id ? await db.CreativeScore.get(id).catch(() => null) : null;
  if (!rec?.oasis_message_id) return Response.json({ replies: [] });
  const key = secrets.get("OASIS_API_KEY");
  const [config] = await db.OasisConfig.list();
  if (!key || !config) return Response.json({ error: "Connect Oasis first." }, { status: 400 });

  try {
    const page = await oasis(key, "GET", `/rooms/${rec.oasis_room_id}/messages?limit=100`);
    return Response.json({ replies: repliesFor(page?.messages, rec.oasis_message_id, rec.ref, config.agent_id) });
  } catch (err) {
    return Response.json({ error: err instanceof OasisError ? err.message : "Couldn't reach Oasis." }, { status: 502 });
  }
}
