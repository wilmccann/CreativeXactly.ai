# Madison Avenue hackathon: team baseline

This is the team's shared brief for Claude Code. It holds everything we know so far, so we can pick an idea together and then build it. Read all of it before doing anything.

**Status:** no idea chosen yet. Until "Team decisions" is filled in, Claude Code's job is to help the team compare and sharpen ideas (see "How Claude Code should help"). Don't scaffold the app or write product code until then.

## Event facts

- **Event:** Madison Avenue: The Media and Advertising Hackathon (Plug and Play VC and Base44). Friday, December 11, 2026, 9 AM to 6 PM, New York.
- **Hard rule:** every project must be built on Base44. Every attendee gets a Builder plan.
- **No code before Friday.** Research, interviews and sketches done earlier are fine. Prototypes built before today can be used as references only; rebuild them in Base44.
- **Teams:** up to 4 people. Marketers, media buyers and creatives are welcome, with no coding needed.
- **Organizers' advice:** build a company, not a project. Pick a track and one specific user. Know what that user relies on today, what they pay and where it falls short. Decide who would pay you and how much.
- **Prizes:** Overall Winner ($1,000), Best Use of Oasis ($500 plus a $1,000 credit) and Best Content ($150).
- **Judges include** people from Base44, Oasis (its CTO and go-to-market lead), Plug and Play, and Olyzon, which builds AI agents for planning and buying streaming TV ads.

### Tracks (organizers' descriptions)

| Track | Problem |
| --- | --- |
| Agents Buy Media | AI agents that plan, negotiate and buy media from a single brief |
| Ads After Search | Helping brands show up inside ChatGPT, AI answers and shopping agents |
| Save the Publisher | New ways for publishers and streamers to earn when AI takes the traffic |
| The Creative Department | AI creative with taste, brand guardrails and proof that it performs |

## Team

| Name | Background | Interested in |
| --- | --- | --- |
| _(add name)_ | Two years on Amazon Publisher Services' streaming TV supply-side platform (Fire TV and Prime Video Channels): header bidding, OpenRTB and prefetch VAST integrations at 30+ billion bid requests a month from 30 large streaming publishers. New to the buy side (DSPs, smaller ad platforms). | AI agents buying and selling ads; the Prebid Sales Agent; a project to discuss in ad-tech interviews |
| _(add name)_ | Built a prototype TikTok creative scorer: https://creative-suitability-scorer.vercel.app/ | Scoring ad creative against platform and brand guidelines |
| _(add name)_ | | |
| _(add name)_ | | |

## Candidate ideas

These are starting points, not decisions. Add, merge or drop ideas freely.

| # | Idea | Track | Base44's part | Oasis's part (optional) | The demo moment |
| --- | --- | --- | --- | --- | --- |
| 1 | **Score, fix, rescore:** score a TikTok ad image, explain each score, propose fixes, generate a revised version and score it again | Creative Department | Scoring app, rubric, before-and-after view | — | The score jumps after the fix |
| 2 | **Creative reviewer in Slack:** the team drops ads in Slack; an agent scores them and asks the brand approver to sign off | Creative Department | Scoring logic and approval log | The Slack teammate, with ask-first approvals | Approver signs off in Slack on stage |
| 3 | **Brand rules scorer:** a brand uploads its guidelines, which become extra scoring categories beside TikTok best practices | Creative Department | Rule editor and scorer | — | A brand-rule violation caught and explained |
| 4 | **Selling agent for a mid-size streamer:** buyers' AI agents query it, negotiate within the publisher's rules and book after a person approves | Agents Buy Media | AdCP-shaped tools via App MCP, rules, deal desk | Approval alerts in Slack | Claude, as a buyer's agent, gets refused below the price floor, then books |
| 5 | **Buyer's console over Prebid Sales Agents:** one brief goes to several publishers running the Prebid Sales Agent; offers are compared and booked | Agents Buy Media | The whole buyer app; backend functions call the sellers | A planning teammate | One brief, offers from three publishers on one table |
| 6 | **One creative, every screen:** score the same ad for TikTok and for streaming TV, which has different formats and rules | Creative Department | Multi-platform scorer | — | Same ad passes TikTok, fails streaming TV, and why |
| 7 | **Creative check inside an agent ad buy:** combine 5 and 1, so creatives are checked before submission to the seller | Agents Buy Media | Both | — | A buy pauses until a weak creative is fixed (stretch) |
| 8 | **AI answer repair:** find what AI assistants get wrong about a brand and trace each error to its source page | Ads After Search | Product facts, fix list | Weekly checks | A wrong answer traced to an old review |
| 9 | **Publisher trip planner by text:** a regional travel site sells booking requests instead of page views | Save the Publisher | Reviews, partners, earnings | WhatsApp or iMessage guide | A reader books an inn by text |

### How to compare ideas

Score each idea from 1 (weak) to 3 (strong) on each line, then discuss the top two.

| Criterion | Question |
| --- | --- |
| Specific user | Can we name one job title and company type? |
| Real pain | Would that person describe this problem without prompting? |
| Who pays | Is there a buyer and a believable price? |
| One-day demo | Can we show the key moment working live by 4 PM? |
| Track fit | Would a judge immediately see which track it answers? |
| Base44 central | Is Base44 clearly the product, not a wrapper? |
| Team fit | Does it use what each of us knows? |
| After the event | Is it worth continuing or showing in interviews? |
| Oasis (optional) | Does Oasis do real work, if we want that prize? |

## Market facts we've checked

Use these in the pitch. Re-check anything time-sensitive before quoting it.

**Creative scoring**
- Vidmob and CreativeX sell pre-flight creative scoring to large brands. Vidmob scores assets against brand guidelines and platform best practices, and says its scoring doesn't take media performance into account. Pricing is by quote.
- TikTok's Symphony Automation, inside Ads Manager, scans uploaded videos and images and applies improvements based on TikTok's best practices.
- In a July 2026 TikTok and WARC report, 90% of marketers used AI as a core creative tool and 88% reported more creative volume, but only 45% saw significant quality improvements.

**AI agents buying ads**
- AdCP (Ad Context Protocol) is the emerging standard. A seller agent must support `get_products` and `create_media_buy` over MCP or A2A. Version 3.3 (December 3, 2026) added TV, print, billboard and creator buys.
- FOX has run agent-to-agent orders since June 2026, with people approving on both sides. Paramount's seller agent was in closed beta in May 2026. NBCUniversal has a proof of concept.
- Direct deals are labor intensive, so publishers usually keep them for brands spending significant amounts. Negotiating one can take weeks of email.

**Publishers and AI search**
- In an IAB survey of 110 US publishers, 95% said AI-driven discovery affects their business moderately or significantly.
- In the National Retail Federation's figures, 53% of shoppers used AI for holiday shopping over Thanksgiving weekend 2026.

## Tools

### Base44 (required)

- Requires Node.js 20.19.0 or later.
- Install the Base44 skills for Claude Code: `npx skills add base44/skills -g`
- Create the project with `base44 create`. Sign in through the browser when prompted. Deploy with `base44 deploy`.
- Set secrets with `base44 secrets set`. Never hard-code keys.
- Never commit `base44/.app.jsonc`. The generated `.gitignore` already excludes it.

Project layout:

```
base44/
  config.jsonc
  entities/                  one .jsonc schema per entity
  functions/<name>/entry.ts  one folder per backend function; folder name = function name
  shared/                    shared code
src/                         frontend
```

Backend functions:
- Use `createClientFromRequest` from `npm:@base44/sdk` and return a `Response`.
- Read secrets inside the handler: `import { secrets } from "base44:runtime"` and then `secrets.get("NAME")`.
- Direct HTTP calls have no user context, so use `asServiceRole` for data access in those cases.
- Functions can be called at `https://<app-domain>/functions/<name>`, which is handy for testing with cURL.
- Limits: 5 minutes of runtime, 128 MB of memory and chains of at most 7 functions.

Entities: JSON Schema with `type: "object"`, `properties` and a top-level `required` array. Field types are string, integer, number, boolean, array and object. Don't define `id`, `created_date` or `created_by`. Deploy with `entities push` or `deploy`.

App MCP: a published app can expose backend functions as tools for Claude, ChatGPT or Cursor. A tool's name matches its function name. Use "Sign in required (OAuth)" mode to let assistants run tools; public mode only lets them read data.

### Oasis (optional; for the Oasis prize)

- AI agent teammates that work in Slack, WhatsApp and iMessage, with shared rooms, per-tool approvals (Auto, Ask first or Off) and spending caps.
- **API:** base URL `https://api.joinoasis.com/api/v1`, with the key in the `X-API-Key` header. Owners or admins create keys in Settings → API.
- **Trigger a teammate:** `POST /rooms/{room_id}/messages` with `content`, plus `mentions` set to the teammate's agent ID. Send an `idempotency_key` with each message.
- **Read replies:** `GET /rooms/{room_id}/messages`.
- **Plan:** Slack, WhatsApp and iMessage are listed under the Pro plan, which has a 14-day free trial. The free plan includes about 2 hours of agent work time.

### Prebid Sales Agent (for ideas 5 and 7)

- An open-source AdCP seller agent from Prebid (not the same project as Prebid Server). Alpha software: pin one version and don't upgrade today.
- **Run locally:** `git clone https://github.com/prebid/salesagent.git`, then `docker compose up -d`. Admin UI at `http://localhost:8000/admin`, MCP at `/mcp/`, A2A (JSON-RPC 2.0) at `/a2a`.
- **Mock adapter:** simulates delivery and spends nothing. Use it instead of Google Ad Manager.
- **Several publishers:** multi-tenant mode isolates each publisher on its own subdomain.
- **Approvals:** set per publisher to "require-human" or "auto-approve". Approval requests can go to Slack through `hitl_webhook_url`.
- **Buyer auth:** bearer tokens; an advertiser's API token for MCP, or the `Authorization` header for A2A.
- **Reachability:** Base44's backend functions run in the cloud and can't reach `localhost`. Use a tunnel (ngrok or Cloudflare Tunnel) or deploy it (Fly.io takes about 10–15 minutes and needs a payment method for Postgres).
- **Fallback:** if it isn't answering by 11 AM, point the app at AdCP's public test agent instead.

### AdCP field names (for ideas 4, 5 and 7)

- `get_products` request: `buying_mode` ("brief", "wholesale" or "refine") and `brief`. Response: `products`, each with `product_id`, `name`, `description`, `format_ids`, `delivery_type` and `pricing_options` (`pricing_option_id`, `pricing_model`, `currency`, `fixed_price`).
- `create_media_buy` request: `brand`, `start_time`, `end_time`, `account`, and `packages` with `product_id`, `pricing_option_id` and `budget`. A buy waiting for human approval returns `status: "submitted"` with a `task_id` and no `media_buy_id` yet.

### The creative scorer prototype (for ideas 1, 2, 3 and 6)

- **Inputs:** an image (JPG, PNG or WebP) plus advertiser context: name, industry, campaign objective, creative style, TikTok Pixel status, product catalog, active SKUs and Smart+ use.
- **Categories:** vertical format fit, hook strength, native feel, sound-on viability, text overlay quality, human presence, CTA clarity, and signal and catalog readiness.
- **Modes:** single, batch and CSV.
- **Notes for the rebuild:** "suitability" usually means brand safety in advertising, so "creative readiness" may confuse judges less. Signal and catalog readiness is about the ad account, not the image, so consider reporting it separately. Questions for its author: how scoring works, whether the same image scores the same twice, and whether any performance data backs the scores.

## Team decisions

Fill these in together. Claude Code drafts options and points out gaps; the team decides.

| Decision | Answer |
| --- | --- |
| Track | _TBD_ |
| One specific user (role and company type) | _TBD_ |
| Their problem, in one sentence | _TBD_ |
| What they use today, and where it falls short | _TBD_ |
| Who pays, and how much | _TBD_ |
| The solution, in one sentence | _TBD_ |
| The one moment the demo must show | _TBD_ |
| Use Oasis? | _TBD_ |
| In scope today | _TBD_ |
| Out of scope today | _TBD_ |
| Roles (who builds, who pitches, who plays the user) | _TBD_ |
| Who owns and can reuse the code afterward | _TBD_ |

Once these are filled in, add sections for the data model, backend functions, demo script and day plan, then start building.

## How Claude Code should help

**While ideating**
- Ask one question at a time, and keep options short enough to compare.
- Score ideas against "How to compare ideas" when asked, and show the scores in a table.
- Point out ideas that can't be demonstrated convincingly in one day, or where Base44 isn't central.
- Draft a 30-second pitch for any idea on request: user, problem, solution, who pays.
- Don't decide for the team, and don't start building.

**Once decided**
- Write the spec sections into this file first and get the team's agreement.
- Then build in this order: data, core backend function, the demo moment, screens, extras.

## Working rules

1. **Demo first.** Build only what the 3-minute demo needs.
2. **Use invented data.** No real customer data and no real ad spend. Label simulated numbers as simulated in the UI.
3. **Keep decisions that matter in code.** If a model's output could cost money, break a rule or set a score, check it in plain code with tests.
4. **Keep core logic portable.** Put it in `base44/shared/` as plain TypeScript with no Base44 imports.
5. **Commit often** to a team GitHub repo.

## Ownership and keeping the code

- Base44's terms say you own the generated code, but Base44 gets a permanent license to use it, including for AI training and marketing. Don't put confidential material in it.
- The event page publishes no IP rules. Ask the organizers at kickoff.
- Agree as a team who may reuse the code. For example, add an open-source license such as MIT.
- Export everything before the free Builder plan ends.

## Suggested day plan

| Time | Work |
| --- | --- |
| 9:00–10:00 | Kickoff; compare ideas; fill in "Team decisions" |
| 10:00–12:00 | Data model and the core backend function |
| 12:00–14:00 | The demo moment, working end to end |
| 14:00–16:00 | Screens, integrations and extras |
| 16:00–17:00 | Full runs and demo rehearsal |
| 17:00–18:00 | Presentations |

If time runs short, cut extras before anything the demo moment depends on.

## References

- Event page: https://luma.com/media-hack-nyc
- Team planning doc: https://claude.ai/artifact/RioyPf71HTziv38ZReZSeb
- Creative scorer prototype: https://creative-suitability-scorer.vercel.app/
- Base44 with Claude Code: https://docs.base44.com/developers/backend/quickstart/quickstart-with-ai.md
- Base44 project structure: https://docs.base44.com/developers/backend/overview/project-structure.md
- Base44 backend functions: https://docs.base44.com/developers/backend/resources/backend-functions/overview.md
- Base44 entity schemas: https://docs.base44.com/developers/backend/resources/entities/entity-schemas.md
- Base44 App MCP: https://docs.base44.com/Integrations/app-mcp.md
- Base44 terms of service: https://base44.com/about-us/legal/terms-of-service
- Oasis API: https://joinoasis.com/docs/api
- Prebid Sales Agent: https://docs.prebid.org/agents/salesagent.html and https://github.com/prebid/salesagent
- AdCP tasks: https://docs.adcontextprotocol.org/dist/docs/3.1.20/media-buy/task-reference
- Vidmob pre-flight scoring: https://help.vidmob.com/en/articles/8985928-how-to-use-vidmob-s-pre-flight-checks-to-increase-compliance
- TikTok Symphony Automation: https://ads.tiktok.com/business/en/blog/symphony-automation
- TikTok and WARC report: https://ads.tiktok.com/business/en-CA/blog/warc-report-new-creative-advantage
