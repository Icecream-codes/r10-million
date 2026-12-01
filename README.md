# R10 Million: The First Year — playable prototype

Episode 1 of the interactive story from the game design document. You choose one of five characters, receive R10 million, and make five decisions in the first week.

## Run it

```bash
cd game
python3 -m http.server 8765        # then open http://localhost:8765
```

Open it on a phone, or in a desktop browser, where it shows as a 9:16 phone frame. It works offline after the first load (service worker), so the demo doesn't depend on venue wifi.

| URL | What it does |
|---|---|
| `/` | Normal game: 18+ gate, title, character select, Episode 1 (5 decisions), summary, Betway screen |
| `/?demo=1` | **Panel demo mode**: decisions 1.1 and 1.5 only (about 60 seconds). `?demo=0` turns it off. Also in the ☰ menu |
| `/#stats` | Presenter analytics: starts, completion, drop-off by decision, choice splits, tip reads, Betway opt-ins. "Add 250 test plays" fills it with synthetic data |
| `/?preset=thabo&path=A,A,C,D` | Jump to a state (for screenshots and QA). Follow-ups use a dot: `C.C2` |

Presenter keys: **1–4** or **A–D** choose an option, **Enter** continues. **Hold** any option to see its cost.

## How it's built

- **No framework, no build step.** Plain HTML, CSS and JavaScript modules.
- `js/engine.js` is the **deterministic rules engine**: every rand moves through it, and nothing is random. Content files describe what happens; the engine decides how much.
- `js/content/` holds the characters, Episode 1, the financial literacy pop-ups and the photo credits.
- **Stacks** (design doc 14.3): five hidden stacks (financial health, social capital, mental health, external risk, recovery potential), plus named pressures such as `family_expectations` and `secrecy`. The ending formula from 15.4 is implemented (`endingScore`, `tierFor`), ready for Episode 8.
- Analytics events stay on the device (localStorage). Nothing is sent anywhere.

## Tests

```bash
npm test                     # walks all 4,800 Episode 1 paths and checks money is conserved
cd tools && npm install && node qa.mjs   # browser walkthrough with screenshots (needs the server running)
```

## Changes from the design document

| Design doc | Prototype | Why |
|---|---|---|
| Sizwe wins R10m on a Betway accumulator | A developer buys his late grandfather's stand | A Betway-sponsored game must not show a Betway bet creating wealth (s15, reg 3). Decided 1 Dec 2026 |
| Betway branding on the title screen | Betway appears only on the final screen, as an optional green panel | Matches the deck: story first, Betway second, opt-in |
| Thabo: "You owe SARS R1.2M" on the settlement | The call is a scam posing as his attorney's office | A literacy game shouldn't teach that settlements create tax bills payable over the phone |
| Nedbank / FNB named, with "mediocre returns, high fees" | "The bank's private banker" | No negative claims about real companies |
| Real I Blew It contestants named as inspiration | Not named anywhere in the game | Privacy and reputational risk; "inspired by real South African stories" instead |
| Ma'Dlamini "goes out to celebrate" on the night her husband's payout lands | "Feed everyone properly" for the mourners | Fits her story |
| Email/phone capture at game start | No data captured at all | The deck promises "no account"; capture belongs at the optional Betway step, with POPIA consent |
| "-R50K/year inflation erosion" on R10m | "About R400,000 a year at an illustrative 4%" | Arithmetic |
| "For 65.7% of South Africans who gamble" | "For the two in three South Africans who gamble", with the NGB source | Wording matched to the source |
| 5-minute demo flow | `?demo=1`: two decisions, about 60 seconds | The whole presentation is 2–5 minutes |

## Visuals

The scenes are real South African location photos from Wikimedia Commons (see [CREDITS.md](CREDITS.md)). They stand in for the AI-generated cinematic scenes the design doc specifies. To replace them, generate images with the prompts in [PROMPTS.md](PROMPTS.md) and save them over the files in `assets/scenes/` using the same names. No code changes needed. Then bump `CACHE` in `sw.js` so installed copies refresh.
