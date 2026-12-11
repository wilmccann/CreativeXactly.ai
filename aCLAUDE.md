# Riverline Deal Desk: a seller agent for a streaming publisher

This file is the starting brief for Claude Code. Read all of it before writing code.

## Context

- **Event:** Madison Avenue: The Media and Advertising Hackathon (Plug and Play VC and Base44). Friday, December 11, 2026, 9 AM to 6 PM, New York.
- **Track:** Agents Buy Media ("AI agents that plan, negotiate and buy media from a single brief"). Pitch this project as the seller-side half that every buying agent needs.
- **Hard rule:** every project must be built on Base44. Attendees get a Builder plan. No code was allowed before Friday.
- **Optional prize:** Best Use of Oasis ($500 plus a $1,000 credit). Oasis provides multiplayer AI agent teammates in Slack, WhatsApp and iMessage.
- **Teams:** up to 4 people. Marketers and media buyers are welcome, with no coding needed.
- **Owner's background:** two years on Amazon Publisher Services' streaming TV supply-side platform (Fire TV and Prime Video Channels). Work covered publisher supply ingress through header bidding, OpenRTB and prefetch VAST integrations, at 30+ billion bid requests a month from 30 large streaming publishers. Limited knowledge of DSPs and the buy side.

## The product in one paragraph

Mid-size streaming publishers can't afford to build their own seller agents, as FOX, NBCUniversal and Paramount have. Their direct deals take weeks of email, so sales teams take only big budgets and sell the rest programmatically at lower prices. Riverline Deal Desk is a seller agent that buyers' AI agents can query and book through AdCP-shaped tools. It proposes packages from the publisher's inventory and negotiates within the publisher's rules. It books nothing until a person approves.

## Scenario (all invented)

- **Riverline TV:** 40 free ad-supported streaming channels on smart TVs and streaming devices, about 300 million ads a month. Three salespeople take direct deals only above $50,000. Programmatic average price: $9 per thousand ads (CPM).
- **Kara:** VP of ad sales at Riverline. The customer. Wants more direct revenue without hiring.
- **Omar:** yield and ad operations manager. Sets floors and rules, and approves every deal.
- **Jen:** marketing lead at a regional mattress chain, with a $20,000 TV budget.
- **Jen's buying agent:** her agency's AI agent. In the demo, Claude plays it, connected to the app's MCP server.

### Omar's rulebook (seed data)

| Rule | Value |
| --- | --- |
| Price floor | Per product, for example $14 CPM on prime-time movie channels |
| Largest discount off the rate card | 15% |
| Blocked categories | Alcohol and gambling on kids' channels |
| Competitive separation | No two brands in the same category on the same product with overlapping dates (for example, two mattress brands) |
| Minimum spend | $5,000 per media buy |

## Architecture

Everything runs on Base44. Oasis is optional and only notifies.

| Part | Built with | Job |
| --- | --- | --- |
| AdCP tools | Base44 backend functions, exposed through App MCP | What buyer agents call |
| Inventory, rules and deals | Base44 entities | The data |
| Deal desk | Base44 frontend | Omar's approval queue, deal log, rules editor and inventory view |
| Approval alert (optional) | Oasis API, called from a backend function | Posts "approval needed" to a Slack-connected Oasis room |
| Demo buyer | Claude with a custom connector to the app's MCP server | Plays Jen's buying agent |

### Design rules

1. **Rules are enforced in code, never by a language model.** Floors, discount caps, blocked categories, separation and minimum spend are plain TypeScript checks in `base44/shared/rules.ts`, with unit tests. A model may match briefs to products and write explanations, but it never decides a price or approval.
2. **Every refusal cites a rule.** Error and counter-offer messages name the rule, for example "Below the $14.00 CPM floor for prime-time movies."
3. **No buy is final without Omar.** `create_media_buy` always returns `status: "submitted"` in the demo. Only an approval in the deal desk moves a buy forward.
4. **Every negotiation step is logged** in `NegotiationLog`, so the deal desk can replay it.
5. **No real ad server and no real spend.** Delivery data is simulated and labeled that way in the UI.

## Base44 setup

- Requires Node.js 20.19.0 or later.
- Install the Base44 skills for Claude Code: `npx skills add base44/skills -g`
- Create the project with `base44 create`. Sign in through the browser when prompted. Deploy with `base44 deploy`.
- Set secrets with `base44 secrets set`. Never hard-code keys.
- Never commit `base44/.app.jsonc`. It links the folder to the app, and the generated `.gitignore` already excludes it.
- Turn on GitHub sync so the code survives the event.

### Project layout

```
base44/
  config.jsonc
  entities/                  one .jsonc schema per entity
  functions/<name>/entry.ts  one folder per backend function; folder name = function name
  shared/                    shared code (rules.ts, pricing.ts, matching.ts)
src/                         deal desk frontend
```

### Backend function conventions

- Use `createClientFromRequest` from `npm:@base44/sdk` and return a `Response`.
- Read secrets inside the handler: `import { secrets } from "base44:runtime"` and then `secrets.get("NAME")`. Don't read them at the top of the module.
- Direct HTTP calls have no user context, so use `asServiceRole` for data access in tools that buyer agents call.
- Limits: 5 minutes of runtime, 128 MB of memory and chains of at most 7 functions.

### Entity schema format

JSON Schema with `type: "object"`, `properties` and a top-level `required` array. Field types are string, integer, number, boolean, array and object; strings take `enum` and `format`. Don't define `id`, `created_date` or `created_by`. Deploy entities with `entities push` or `deploy`.

## Data model

| Entity | Key fields |
| --- | --- |
| `Channel` | name, genre, is_kids (boolean), monthly_impressions |
| `Product` | product_id, name, description, channel_names (array), daypart (prime, daytime, late_night), format_ids (array), delivery_type (guaranteed or non_guaranteed), rate_card_cpm, floor_cpm, available_impressions, blocked_categories (array) |
| `PolicySettings` | max_discount_pct (15), min_spend_usd (5000), programmatic_avg_cpm (9) |
| `MediaBuy` | media_buy_id, task_id, buyer_agent, brand_name, brand_category, packages (array of product_id, pricing_option_id, budget, agreed_cpm), total_budget, start_time, end_time, status (submitted, approved, rejected, active, completed), decision_note, decided_at |
| `NegotiationLog` | buyer_agent, brand_name, product_id, asked_cpm, offered_cpm, outcome (accepted, countered, refused), rule_cited, timestamp |

Seed 6–8 products across movies, sports highlights, kids, cooking and late-night. Include at least one product that Jen's budget can buy without a discount.

## Tools buyer agents call

These follow AdCP 3.1 field names so the project can grow into the real standard. They are simplified for the demo, so call them "AdCP-shaped" and not "AdCP-compliant."

### `get_products`

- **Request:** `buying_mode` ("brief" or "refine"), `brief` (string, when the mode is "brief"), `refine` (array, when the mode is "refine"), optional `brand` ({ name, category }).
- **Brief mode:** matches the brief to products by genre, daypart and budget, and drops products whose `blocked_categories` include the brand's category.
- **Refine mode:** this is the negotiation. The buyer names a `product_id` and a `requested_cpm`. The response is accepted (at or above the floor and within the discount cap), countered (the lowest allowed price, or a cheaper product) or refused, and always names the rule.
- **Response:** `{ "status": "completed", "message": "...", "products": [ { "product_id", "name", "description", "format_ids": [{ "id" }], "delivery_type", "pricing_options": [ { "pricing_option_id", "pricing_model": "cpm", "currency": "USD", "fixed_price" } ] } ] }`

### `create_media_buy`

- **Request:** `brand`, `start_time`, `end_time`, and `packages`, each with `product_id`, `pricing_option_id` and `budget`. Real AdCP also requires `account`. Accept it but don't require it.
- **Checks:** every rule in `rules.ts`, plus inventory availability.
- **Errors:** `{ "errors": [ { "code", "message", "field", "suggestion" } ] }`
- **Success:** creates a `MediaBuy` with status `submitted` and returns `{ "status": "submitted", "task_id": "...", "message": "Sent to Riverline for approval." }`. Real AdCP returns no `media_buy_id` until approval.

### `get_task_status`

- **Request:** `task_id`. This stands in for AdCP's `tasks/get`, which isn't an ordinary tool name.
- **Response:** `submitted` while waiting. Once approved, `completed` with `media_buy_id`, `media_buy_status` and `packages`. Once rejected, `failed` with Omar's note.

### `get_media_buy_delivery` (if time allows)

Returns simulated impressions and spend for an approved buy, labeled `"simulated": true`.

### Functions that are not exposed to buyers

- `decide_media_buy`: approve or reject from the deal desk. Writes `decision_note` and `decided_at`.
- `notify_oasis`: optional; see below.
- `seed_demo_data`: resets the demo.

## App MCP

- Publish the app, then turn on App MCP and enable only the four buyer tools.
- Use the "Sign in required (OAuth)" mode. Public mode only lets assistants read data; it can't run tools.
- A tool's name matches its backend function name. Renaming a tool forces users to approve it again.
- Claude connects as a custom connector over Streamable HTTP.
- **Check early on Friday:** confirm that App MCP passes the tool arguments to the backend function as expected.

## Oasis (optional)

- **API:** base URL `https://api.joinoasis.com/api/v1`, with the key in the `X-API-Key` header. Owners or admins create keys in Settings → API.
- **Approval alert:** `POST /rooms/{room_id}/messages` with `content`, plus `mentions` set to the teammate's agent ID so it responds. Send an `idempotency_key` with each message.
- **Lookups:** use `GET /me/organization` for the organization ID, then `GET /organizations/{org_id}/agents` and `GET /organizations/{org_id}/rooms`.
- **Secrets:** `OASIS_API_KEY`, `OASIS_ROOM_ID` and `OASIS_AGENT_ID`.
- **Plan:** Slack, WhatsApp and iMessage are listed under the Pro plan, which has a 14-day free trial.
- **Stretch goal:** connect the Oasis teammate to the app's MCP server so it can summarize the deal and the negotiation log for Omar in Slack.

## Demo script (3 minutes)

1. Jen's $20,000 brief gets today's answer: "Our direct minimum is $50,000."
2. Claude, as her buying agent, sends the brief to Riverline's agent and gets three packages.
3. It asks for 30% off. The agent refuses, cites the floor, and offers a cheaper late-night package.
4. It books. The status shows "submitted," and Omar's approval request appears in Slack and the deal desk. He approves on stage.
5. Claude checks the task and sees the media buy confirmed. The deal desk shows the price against Riverline's $9 programmatic average, plus simulated delivery.

Open with the buyer's agent booking, so judges see the "Agents Buy Media" angle first.

## Suggested day plan

| Time | Work |
| --- | --- |
| 9:00–10:00 | Kickoff, team, and a check that App MCP passes tool arguments |
| 10:00–12:00 | Entities, seed data, `rules.ts` with tests, `get_products` |
| 12:00–14:00 | `create_media_buy`, `get_task_status`, `decide_media_buy` |
| 14:00–16:00 | Deal desk screens, App MCP setup, Claude connector, Oasis alert |
| 16:00–17:00 | End-to-end runs and demo rehearsal |
| 17:00–18:00 | Presentations |

If time runs short, drop delivery reports and Oasis first. Never cut the rules engine or the approval step.

## How to verify

- Unit-test `rules.ts`: floor, discount cap, blocked category, separation and minimum spend, each passing and failing.
- Call each function over HTTP with cURL at `https://<app-domain>/functions/<name>`.
- Run the full demo through Claude's connector before 4 PM.
- AdCP's command-line tool can call any agent URL, for example `npx @adcp/sdk@latest <mcp-url> get_products '{"buying_mode":"brief","brief":"..."}' --oauth`. Expect some differences, since the tools are simplified.

## Interview talking points

| Owner's experience | What the project adds |
| --- | --- |
| OpenRTB bid requests | OpenRTB prices one impression in milliseconds; AdCP agrees a whole deal over minutes or days. |
| Header bidding for 30 large publishers | A publisher's rules are its product, enforced in code |
| Prefetch VAST | The agent sells only formats the player can serve (`format_ids`) |
| Supply ingress at scale | When every publisher runs an agent, the hard parts are rate limits, caching and stale availability |

## After the hackathon

1. **Week 1:** rebuild the seller in code with AdCP's Python SDK, or with a copy of Prebid's open-source sales agent and its mock ad server. Run AdCP's `full_sales_flow` test against it.
2. **Week 2:** build a buyer agent that sends one brief to several sellers, including AdCP's public test agent, and compares the offers.
3. **Then:** add ad-pod positions, frequency caps and finer ad-break separation.
4. **Publish:** a GitHub repo, a 2-minute video and a write-up of what buyers said.

## Open questions

- Can the project move off Base44 after the event? Ask at kickoff.
- Would $20,000 advertisers buy direct streaming deals if minimums disappeared? Ask the media buyers there.
- Is 5% of closed deals the right price for Riverline? Test it with people who sell streaming ads.

## References

- AdCP tasks: https://docs.adcontextprotocol.org/dist/docs/3.1.20/media-buy/task-reference
- AdCP `get_products`: https://docs.adcontextprotocol.org/dist/docs/3.1.20/media-buy/task-reference/get_products
- AdCP `create_media_buy`: https://docs.adcontextprotocol.org/dist/docs/3.1.20/media-buy/task-reference/create_media_buy
- Prebid Sales Agent: https://github.com/prebid/salesagent
- Base44 with Claude Code: https://docs.base44.com/developers/backend/quickstart/quickstart-with-ai.md
- Base44 project structure: https://docs.base44.com/developers/backend/overview/project-structure.md
- Base44 backend functions: https://docs.base44.com/developers/backend/resources/backend-functions/overview.md
- Base44 entity schemas: https://docs.base44.com/developers/backend/resources/entities/entity-schemas.md
- Base44 App MCP: https://docs.base44.com/Integrations/app-mcp.md
- Oasis API: https://joinoasis.com/docs/api
- Planning doc: https://claude.ai/artifact/RioyPf71HTziv38ZReZSeb
