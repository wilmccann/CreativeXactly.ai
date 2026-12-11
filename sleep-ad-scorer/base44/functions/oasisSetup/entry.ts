import { createClientFromRequest } from "npm:@base44/sdk";
import { secrets } from "base44:runtime";
import { cleanKey, oasis, OasisError, ROOM_NAME, TEAMMATE_NAME, TEAMMATE_PROMPT } from "../../shared/oasis.ts";

// GET-style status check with {}; pass {connect: true} (admins only) to create
// or reuse the reviewer teammate and the review room.
export default async function (req: Request): Promise<Response> {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me().catch(() => null);
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const { connect } = await req.json().catch(() => ({}));
  const key = cleanKey(secrets.get("OASIS_API_KEY"));
  const [existing] = await base44.asServiceRole.entities.OasisConfig.list();
  const status = { hasKey: Boolean(key), connected: Boolean(key && existing), isAdmin: user.role === "admin", teammate: TEAMMATE_NAME, room: ROOM_NAME };
  if (!connect) return Response.json(status);
  if (user.role !== "admin") return Response.json({ error: "Only an app admin can connect Oasis." }, { status: 403 });
  if (!key) return Response.json({ error: "Add the OASIS_API_KEY secret first." }, { status: 400 });

  try {
    const { org_id } = await oasis(key, "GET", "/me/organization");
    const agents = await oasis(key, "GET", `/organizations/${org_id}/agents`);
    const agent = agents.find((a: any) => a.name === TEAMMATE_NAME) ?? await oasis(key, "POST", `/organizations/${org_id}/agents`, {
      name: TEAMMATE_NAME,
      agent_role: "Sleep-health ad compliance reviewer",
      description: "Reviews sleep-health TikTok ads sent from the Sleep Ad Scorer.",
      system_prompt: TEAMMATE_PROMPT,
      response_style: "direct",
    });
    const rooms = await oasis(key, "GET", `/organizations/${org_id}/rooms`);
    const room = rooms.find((r: any) => r.name === ROOM_NAME && !r.archived && r.agent_participants?.includes(agent.agent_id)) ?? await oasis(key, "POST", `/organizations/${org_id}/rooms`, {
      name: ROOM_NAME,
      description: "Ads sent from the Sleep Ad Scorer for review.",
      agent_participants: [agent.agent_id],
      visibility: "private",
    });
    const config = { org_id, agent_id: agent.agent_id, room_id: room.id };
    if (existing) await base44.asServiceRole.entities.OasisConfig.update(existing.id, config);
    else await base44.asServiceRole.entities.OasisConfig.create(config);
    return Response.json({ ...status, connected: true });
  } catch (err) {
    console.error("[oasisSetup]", (err as Error).message);
    return Response.json({ error: err instanceof OasisError ? err.message : "Couldn't connect to Oasis. Try again." }, { status: 502 });
  }
}
