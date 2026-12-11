# CreativeXactly

Our project for Madison Avenue: The Media and Advertising Hackathon (December 11, 2026). It scores TikTok ads for sleep-health products and checks their claims before they run. Built on Base44, with team review in Oasis.

- [sleep-ad-scorer](sleep-ad-scorer/README.md): the app, with its commands
- [Architecture overview](architecture_overview.md): how the app works, covering Base44, the scoring and compliance rules, Oasis review, security and known limits
- [Sleep tech conditions.xlsx](Sleep%20tech%20conditions.xlsx): the product types, FDA categories and red flags the app uses
- [Expected costs](#expected-costs): what it costs to run each month, below

## Expected costs

These are estimates from the published prices on December 11, 2026 ([Base44 pricing](https://base44.com/pricing), [Base44 credits](https://docs.base44.com/Account-and-billing/Credits.md), [Base44 backend pricing](https://docs.base44.com/developers/backend/overview/pricing.md) and [Oasis pricing](https://joinoasis.com/pricing)). No real bill has been checked against them yet.

### What each action costs

| Action | Base44 integration credits | Oasis |
| --- | --- | --- |
| Score one ad on the Score page | 1 for the image upload, plus 1 to 5 for the Claude Sonnet 5 call | Nothing |
| Score one ad in a batch (image links, no upload) | 1 to 5 for the Claude Sonnet 5 call | Nothing |
| Send an ad to Oasis and read the review | Up to about 1.2. The result page checks for replies every 5 seconds for 10 minutes, and 100 function runs cost 1 credit. | About 1 minute of the teammate's Active Work Time, and 2 posts (the request and the decision) |
| Sign in, read and save records | Nothing | Nothing |

Base44 charges about 1 credit for an AI call on its default model and says other models cost more, without giving a figure. The 1 to 5 range for Claude Sonnet 5 with an image is our planning assumption. Score 10 ads and check credit usage in the Base44 dashboard to replace it with a real number.

### Plans

**Base44: Starter or higher.** Private apps need a paid plan. Unused credits expire each month, and Base44 doesn't sell extra credits, so going over means moving up a plan. When credits run out, scoring stops.

| Base44 plan | Billed annually | Billed monthly | Integration credits a month |
| --- | --- | --- | --- |
| Starter | $16 | $20 | 2,000 |
| Builder | $40 | $50 | 10,000 |
| Pro | $80 | $100 | 20,000 |
| Elite | from $160 | from $200 | from 50,000 |

Base44 lists annual prices and says annual billing saves 20%; the monthly prices are worked out from that. The hackathon's Builder plan covers the app until that plan ends.

**Oasis: Free or Pro.** Free ($0) includes about 2 hours of Active Work Time and 1,000 human messages a month. The app's posts count as messages from the person who created the API key. Pro ($199 a month, with a 14-day free trial) includes about 60 hours, Slack, WhatsApp and iMessage, and optional pay as you go above that. Oasis doesn't say exactly how it measures Active Work Time, or whether the API works on Free.

### By month and usage

The low end assumes annual billing and 2 credits per scored ad. The high end assumes monthly billing and 6 credits per scored ad. Reviews add up to 1.2 credits each.

| Usage a month | Base44 credits | Base44 plan | Oasis plan | Total a month |
| --- | --- | --- | --- | --- |
| Pilot: 100 ads, 20 reviews | 225 to 625 | Starter | Free (about 20 minutes of work) | $16 to $20 |
| One brand team: 500 ads, 100 reviews | 1,100 to 3,100 | Starter, or Builder at the high end | Free (about 1.7 hours, near the limit) | $16 to $50 |
| Agency: 2,000 ads, 500 reviews | 4,600 to 12,600 | Builder, or Pro at the high end | Pro (about 8 hours) | $239 to $299 |
| High volume: 10,000 ads, 2,000 reviews | 22,400 to 62,400 | Elite, or a larger Elite size at the high end | Pro (about 33 hours) | From $359 to $399 |

Oasis is the larger cost once reviews pass about 120 a month, because Free's 2 hours run out and Pro is a flat $199. Base44 grows with the number of ads scored.

### Ways to spend less

- **Stop checking for replies once the review arrives.** The result page keeps checking for the full 10 minutes, so most of each review's Base44 credits are spent after the answer is in.
- **Try Base44's default model.** At about 1 credit per call it could cut the scoring cost by up to five times. Compare the scores on a few ads first.
- **Send only the ads that need a second opinion to Oasis.** Ads marked "Do not run" or "No flags found" may not need one.
