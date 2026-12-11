import { createClientFromRequest } from "npm:@base44/sdk";
import { secrets } from "base44:runtime";
import { cleanKey, oasis, OasisError, repliesFor } from "../../shared/oasis.ts";

export default async function (req: Request): Promise<Response> {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me().catch(() => null);
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const { id } = await req.json().catch(() => ({}));
  const db = base44.asServiceRole.entities;
  const rec: any = id ? await db.CreativeScore.get(id).catch(() => null) : null;
  if (!rec?.oasis_message_id) return Response.json({ replies: [], thinking: false });
  const key = cleanKey(secrets.get("OASIS_API_KEY"));
  const [config] = await db.OasisConfig.list();
  if (!key || !config) return Response.json({ error: "Connect Oasis first." }, { status: 400 });

  try {
    // Teammates reply in a thread, which the room listing leaves out. The thread
    // route isn't in Oasis's public docs, so fall back to the room if it fails.
    const thread = await oasis(key, "GET", `/rooms/${rec.oasis_room_id}/threads/${rec.oasis_message_id}`).catch((err) => {
      console.error("[oasisReplies] thread read failed, using the room", (err as Error).message);
      return null;
    });
    const room = await oasis(key, "GET", `/rooms/${rec.oasis_room_id}/messages?limit=100`);
    const messages = [...(thread?.replies?.messages ?? []), ...(room?.messages ?? [])];
    const unique = [...new Map(messages.map((m: any) => [m?.id, m])).values()];
    return Response.json({
      replies: repliesFor(unique, rec.oasis_message_id, rec.ref, config.agent_id),
      thinking: (thread?.replies?.thinking_agent_ids ?? []).length > 0,
    });
  } catch (err) {
    return Response.json({ error: err instanceof OasisError ? err.message : "Couldn't reach Oasis." }, { status: 502 });
  }
}
