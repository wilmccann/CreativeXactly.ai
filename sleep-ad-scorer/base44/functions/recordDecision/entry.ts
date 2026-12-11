import { createClientFromRequest } from "npm:@base44/sdk";
import { secrets } from "base44:runtime";
import { cleanKey, oasis } from "../../shared/oasis.ts";

const DECISIONS = ["Approved", "Changes requested", "Rejected"];

export default async function (req: Request): Promise<Response> {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me().catch(() => null);
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const { id, decision, note } = await req.json().catch(() => ({}));
  if (!DECISIONS.includes(decision)) return Response.json({ error: "Choose a decision." }, { status: 400 });
  const db = base44.asServiceRole.entities;
  const rec: any = id ? await db.CreativeScore.get(id).catch(() => null) : null;
  if (!rec) return Response.json({ error: "That creative can't be found." }, { status: 404 });
  if (decision === "Approved" && rec.compliance_verdict === "Do not run") {
    return Response.json({ error: `This creative can't be approved. ${rec.result.compliance.reason}` }, { status: 400 });
  }
  const cleanNote = String(note ?? "").trim().slice(0, 1000);
  const decidedBy = user.full_name || "Team member";
  const record = await db.CreativeScore.update(rec.id, { review_status: decision, decision_note: cleanNote, decided_by: decidedBy, decided_at: new Date().toISOString() });

  // Tell the Oasis room too. The decision stands even if this fails.
  let postedToOasis = false;
  const key = cleanKey(secrets.get("OASIS_API_KEY"));
  if (key && rec.oasis_message_id) {
    postedToOasis = await oasis(key, "POST", `/rooms/${rec.oasis_room_id}/messages`, {
      content: `${rec.ref}: ${decision} by ${decidedBy}.${cleanNote ? ` Note: ${cleanNote}` : ""}`,
      thread_root_message_id: rec.oasis_message_id,
      also_show_in_main: true,
      idempotency_key: crypto.randomUUID(),
    }).then(() => true, () => false);
  }
  return Response.json({ record, postedToOasis });
}
