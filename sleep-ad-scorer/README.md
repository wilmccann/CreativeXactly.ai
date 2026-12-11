# Sleep Ad Scorer

Scores TikTok creative for sleep-health products and checks the claims before anything runs. Built on Base44, with team review in Oasis. Based on the Creative Suitability Scorer prototype.

For the full design, see the [architecture overview](../architecture_overview.md).

## How it works

1. Upload an image, paste the caption or transcript, and choose one of 26 sleep product types.
2. A Base44 function sends the image to the model, which scores 7 creative dimensions and suggests red flags.
3. Plain code (`base44/shared/`) checks the 19 red flags, sets the scores and decides the recommendation. Compliance can only lower it.
4. "Send to Oasis" posts the creative to an Oasis room, where the Sleep Ad Reviewer teammate replies. A person decides in the app.

It screens for common red flags. It isn't legal advice.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Run the tests |
| `npm run preview:mock` | Local preview with simulated AI and Oasis, at http://localhost:5199 |
| `npx base44 deploy --yes --build` | Deploy to Base44 |
| `python3 -I scripts/build_reference.py "../Sleep tech conditions.xlsx"` | Rebuild the reference data after editing the spreadsheet |

## Secrets

`OASIS_API_KEY`: an Oasis workspace API key (Oasis → Settings → API). Set it in the Base44 dashboard, then choose **Connect Oasis** on any result.
