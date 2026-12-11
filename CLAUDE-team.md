# Hackathon project (name to be decided)

This file is the starting brief for Claude Code. Read all of it before doing anything.

**Status:** the team hasn't chosen a problem or solution yet. Until "Team decisions" is filled in, help the team explore and decide. Don't scaffold the app or write product code.

## Context

- **Event:** Madison Avenue: The Media and Advertising Hackathon (Plug and Play VC and Base44). Friday, December 11, 2026, 9 AM to 6 PM, New York.
- **Hard rule:** every project must be built on Base44. Every attendee gets a Builder plan.
- **Teams:** up to 4 people. Marketers, media buyers and creatives are welcome, with no coding needed.
- **Organizers' advice:** build a company, not a project. Pick a track and one specific user, know what that user relies on today and what they pay, and decide who would pay you and how much.
- **Prizes:** Overall Winner ($1,000), Best Use of Oasis ($500 plus a $1,000 credit) and Best Content ($150).

### Tracks (organizers' descriptions)

| Track | Problem |
| --- | --- |
| Agents Buy Media | AI agents that plan, negotiate and buy media from a single brief |
| Ads After Search | Helping brands show up inside ChatGPT, AI answers and shopping agents |
| Save the Publisher | New ways for publishers and streamers to earn when AI takes the traffic |
| The Creative Department | AI creative with taste, brand guardrails and proof that it performs |

### Team

| Name | Background | Role today |
| --- | --- | --- |
| _(owner)_ | Two years on Amazon Publisher Services' streaming TV supply-side platform (Fire TV and Prime Video Channels): header bidding, OpenRTB and prefetch VAST integrations at 30+ billion bid requests a month from 30 large streaming publishers. Limited buy-side experience. | _TBD_ |
| _TBD_ | | |
| _TBD_ | | |
| _TBD_ | | |

## Team decisions

Fill these in together. Claude Code should help draft options and point out gaps, but the team decides.

| Decision | Answer |
| --- | --- |
| Track | _TBD_ |
| One specific user (role and company type) | _TBD_ |
| Their problem, in one sentence | _TBD_ |
| What they use today, and where it falls short | _TBD_ |
| Who pays, and how much | _TBD_ |
| The solution, in one sentence | _TBD_ |
| The one moment the demo must show | _TBD_ |
| Use Oasis? (only for the Oasis prize) | _TBD_ |
| In scope today | _TBD_ |
| Out of scope today | _TBD_ |
| Who owns and can reuse the code after the event (see "Ownership") | _TBD_ |

Once these are filled in, add sections for the data model, backend functions and demo script before writing code.

## How Claude Code should help before the decisions are made

- Ask one question at a time, and keep options short enough to compare.
- For each idea, check it against the organizers' advice: a specific user, today's alternative, and who pays.
- Point out ideas that can't be demonstrated convincingly in one day.
- Don't decide for the team, and don't start building.

## Base44 setup

- Requires Node.js 20.19.0 or later.
- Install the Base44 skills for Claude Code: `npx skills add base44/skills -g`
- Create the project with `base44 create`. Sign in through the browser when prompted. Deploy with `base44 deploy`.
- Set secrets with `base44 secrets set`. Never hard-code keys.
- Never commit `base44/.app.jsonc`. It links the folder to the app, and the generated `.gitignore` already excludes it.

### Project layout

```
base44/
  config.jsonc
  entities/                  one .jsonc schema per entity
  functions/<name>/entry.ts  one folder per backend function; folder name = function name
  shared/                    shared code
src/                         frontend
```

### Backend function conventions

- Use `createClientFromRequest` from `npm:@base44/sdk` and return a `Response`.
- Read secrets inside the handler: `import { secrets } from "base44:runtime"` and then `secrets.get("NAME")`. Don't read them at the top of the module.
- Direct HTTP calls have no user context, so use `asServiceRole` for data access in those cases.
- Functions can be called at `https://<app-domain>/functions/<name>`, which is handy for testing with cURL.
- Limits: 5 minutes of runtime, 128 MB of memory and chains of at most 7 functions.

### Entity schema format

JSON Schema with `type: "object"`, `properties` and a top-level `required` array. Field types are string, integer, number, boolean, array and object; strings take `enum` and `format`. Don't define `id`, `created_date` or `created_by`. Deploy entities with `entities push` or `deploy`.

### App MCP (if AI assistants need to call the app)

- A published app can expose its backend functions as tools for Claude, ChatGPT or Cursor. A tool's name matches its function name.
- Use the "Sign in required (OAuth)" mode to let assistants run tools. Public mode only lets them read data.

## Oasis (optional)

- **What it is:** AI agent teammates that work in Slack, WhatsApp and iMessage, with per-tool approvals and spending caps.
- **API:** base URL `https://api.joinoasis.com/api/v1`, with the key in the `X-API-Key` header. Owners or admins create keys in Settings → API.
- **Trigger a teammate:** `POST /rooms/{room_id}/messages` with `content`, plus `mentions` set to the teammate's agent ID. Send an `idempotency_key` with each message.
- **Read replies:** `GET /rooms/{room_id}/messages`.
- **Lookups:** use `GET /me/organization` for the organization ID, then `GET /organizations/{org_id}/agents` and `GET /organizations/{org_id}/rooms`.
- **Plan:** Slack, WhatsApp and iMessage are listed under the Pro plan, which has a 14-day free trial.

## Ownership and keeping the code

- Base44's terms say you own the generated code, but Base44 gets a permanent license to use it, including for AI training and marketing. Don't put confidential material in it.
- The event page publishes no IP rules. Ask the organizers at kickoff.
- Agree as a team who may reuse the code. For example, add an open-source license such as MIT.
- Commit to a team GitHub repo throughout the day. Export everything before the Builder plan ends.
- Keep core logic in `base44/shared/` as plain TypeScript with no Base44 imports, so it can move to another platform later.

## Working rules

1. **Demo first.** Build only what the 3-minute demo needs.
2. **Use invented data.** No real customer data and no real ad spend. Label simulated numbers as simulated in the UI.
3. **Keep decisions in code where they matter.** If a model's output could cost money or break a rule, check it in plain code with tests.
4. **Commit often** with short messages.

## Suggested day plan

| Time | Work |
| --- | --- |
| 9:00–10:00 | Kickoff and teams; fill in "Team decisions" |
| 10:00–12:00 | Data model and the core backend function |
| 12:00–14:00 | Remaining backend functions |
| 14:00–16:00 | Screens and integrations |
| 16:00–17:00 | End-to-end runs and demo rehearsal |
| 17:00–18:00 | Presentations |

If time runs short, cut extras before cutting anything the demo's key moment depends on.

## How to verify

- Unit-test any logic that decides prices, rules or approvals.
- Call each backend function with cURL before wiring up the UI.
- Run the full demo end to end before 4 PM.

## References

- Event page: https://luma.com/media-hack-nyc
- Base44 with Claude Code: https://docs.base44.com/developers/backend/quickstart/quickstart-with-ai.md
- Base44 project structure: https://docs.base44.com/developers/backend/overview/project-structure.md
- Base44 backend functions: https://docs.base44.com/developers/backend/resources/backend-functions/overview.md
- Base44 entity schemas: https://docs.base44.com/developers/backend/resources/entities/entity-schemas.md
- Base44 App MCP: https://docs.base44.com/Integrations/app-mcp.md
- Base44 terms of service: https://base44.com/about-us/legal/terms-of-service
- Oasis API: https://joinoasis.com/docs/api
