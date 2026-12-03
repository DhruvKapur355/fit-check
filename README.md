# Fit Check: a GenAI Tesla chatbot for first-time buyers, limited to checked sources

Fit Check is a two-minute chat that tells first-time car buyers, honestly, whether a Tesla fits their life, which one, and what it would cost each month. It is a student prototype for a Kelley School of Business class project, not affiliated with Tesla.

**How it answers (GenAI mode, the default).** No Dialogflow and no Google account needed. Our code finds the topic of each message and the checked sources that cover it (`lib/knowledge.js` + the sources in `agent/fitcheck-agent.mjs`). A generative AI model on our own PC (Open WebUI) then writes the reply from those sources only, citing each one, and it sees the last few messages so follow-up questions work. Code checks every answer (`lib/guard.js`): any number, link, car or money term that isn't in the sources gets it rejected, and the team's written answer shows instead. If the PC is offline, the team's written answers show. The Fit Check questions and verdict cards are guided steps shown exactly as written, so the monthly costs never drift. The Fit Check's progress travels with each message, so it works on Vercel's serverless functions.

**Dialogflow mode (optional).** Set `CHAT_ENGINE=dialogflow` plus the Google variables below to run the Project 1 setup: Dialogflow matches intents first, and an **AI answers** switch appears in the chat.

**The website** (`public/`) is a showroom-style site: full-screen model sections, Vehicles/Charging/Discover menus, a compare page, a monthly-cost estimate page and a charging calculator. Every figure links to a checked source. There is no sign-in, no checkout and nothing can be ordered. The chatbot opens from the button in the bottom-right corner and introduces itself as Fit Check. Car pictures are original generic drawings, and the site says on every page that it is a student prototype, not Tesla.

## What's in the agent (`FitCheck-Dialogflow-ES.zip`)

61 intents, 529 training phrases, all with fixed text responses:

| Area | Intents |
|---|---|
| Start / navigation | Default Welcome (3 buttons: Start the Fit Check, Learn the EV basics first, Talk to a person), Default Fallback, menu.help, smalltalk.thanks_bye, human.handoff |
| EV basics and glossary | ev.basics, glossary.menu, glossary.kwh / range / level2 / supercharger / apr / lease |
| Cost | ev.why, cost.monthly, cost.overview, cost.tax_credit, cost.charging_vs_gas |
| Charging and range | charging.basics, charging.no_home, charging.away_from_home, charging.road_trip, range.basics, range.winter |
| Models, used, money | models.compare, models.cybertruck, models.s_x, buy.used, used.checklist, battery.warranty, insurance.tips, financing.no_credit, fsd.autopilot |
| Purchase and ownership | testdrive.book, buy.process, maintenance.basics |
| **The Fit Check** | quiz.start, 7 answer intents, 8 context fallbacks, 9 results |

### The Fit Check: up to four questions, three honest verdicts

1. Where does the car sleep at night? (plug at home / no plug)
2. Only if no plug: is a Supercharger within about 10 minutes of home or work? (no = **Not yet**)
3. Who usually rides with you? (mostly me = Model 3 / family, friends or gear = Model Y)
4. Which monthly payment fits? (used = lower / new = higher)

| Charging | Rider | Budget | Verdict | Match card (all-in monthly estimate) |
|---|---|---|---|---|
| Plug at home | Me | Used | Good fit | Model 3, used: about $885-925 |
| Plug at home | Me | New | Good fit | Model 3 Standard, new: about $1,045-1,085 |
| Plug at home | Family/gear | Used | Good fit | Model Y, used: about $1,010-1,050 |
| Plug at home | Family/gear | New | Good fit | Model Y Standard, new: about $1,100-1,140 |
| Supercharger nearby | Me | Used | Good fit if... | Model 3, used: about $940-1,020 |
| Supercharger nearby | Me | New | Good fit if... | Model 3 Standard, new: about $1,100-1,180 |
| Supercharger nearby | Family/gear | Used | Good fit if... | Model Y, used: about $1,070-1,155 |
| Supercharger nearby | Family/gear | New | Good fit if... | Model Y Standard, new: about $1,160-1,245 |
| Neither | - | - | Not yet | What would change the answer |

Each card splits payment, charging and insurance, and compares with about $135 a month of gas for a 30-mpg car. Estimates assume 1,000 miles a month, 10% down and a 60-month loan at Experian's 2026 average rates, before sales tax. Sources are listed in `agent/fitcheck-agent.mjs` (checked November 2026).

---

## Only for Dialogflow mode (CHAT_ENGINE=dialogflow)

Skip steps 1 and 2 in GenAI mode.

## Step 1: Put the agent into Dialogflow (about 5 minutes)

1. Go to https://dialogflow.cloud.google.com and sign in with a **personal** Google account. School accounts often block the keys you need in step 2.
2. **Create agent:** name it `FitCheck`, set the language to English and the time zone to America/Indiana/Indianapolis, and let it create a new Google project.
3. Click the **⚙ gear** next to the agent name → **Export and Import** → **RESTORE FROM ZIP** → choose `FitCheck-Dialogflow-ES.zip` → type `RESTORE`.
4. Wait for training to finish (the bell icon). Then test it in the simulator on the right: try `hi`, `take the quiz`, `A`, `B`, `A`.

> **Backup:** if the ZIP import ever fails, run `npm run push:agent` after step 2. It uploads the same intents through Google's API and trains the agent. For this, the service account needs the **Dialogflow API Admin** role.

## Step 2: Give the website a key

1. In Dialogflow, click ⚙ → **General** and click the **Project ID** link. This opens Google Cloud.
2. Go to **IAM & Admin → Service Accounts → Create service account**. Name it `fit-check-web` and give it the role **Dialogflow API Client** (or **Dialogflow API Admin** if you'll use `push:agent`).
3. Open the account → **Keys → Add key → Create new key → JSON**. Keep the downloaded file private and never commit it.

## Step 3: Run it on your laptop

```bash
npm install
cp .env.example .env     # fill in the LLM_* settings for your PC
npm run dev              # http://localhost:3000
```
`npm run dev` runs GenAI mode by default (set the `LLM_*` vars in `.env` to use your PC). `npm test` walks every quiz path and checks that every button matches an intent.

## Step 4: GitHub → Vercel (free `*.vercel.app` URL)

```bash
git remote add origin https://github.com/<your-username>/fit-check.git
git push -u origin main
```
1. Create an **empty** GitHub repo first. This folder is already a git repo with a commit.
2. Go to https://vercel.com/new → import the repo → Framework: **Other**.
3. **Environment Variables:** the `LLM_*` vars (below). Only for Dialogflow mode also add `CHAT_ENGINE=dialogflow`, `DIALOGFLOW_AGENT_TYPE=es`, `DIALOGFLOW_PROJECT_ID` and `GOOGLE_CREDENTIALS` (the whole JSON).
4. Deploy. Your site is `https://<project-name>.vercel.app`. Rename the project under Settings → General for a nicer URL.

## AI answers from your PC (Open WebUI)

For each reply:
1. Our code (or Dialogflow, in Dialogflow mode) finds the topic and the team's written answer.
2. Quiz questions, verdicts and the welcome are shown exactly as written (`"polish": false` in the agent).
3. The site picks up to 5 checked sources: the intent's own sources, then the best matches from the library (`lib/knowledge.js`). If no source covers the question (small talk, off-topic), the AI may only reply briefly with no facts.
4. Your PC's model writes the answer from those sources only, citing them like [1].
5. `lib/guard.js` rejects the answer if it adds a number, link, car or money term that isn't in the sources, cites a source that doesn't exist, has no citations, claims to be Tesla, or is too long. The team's written answer then shows instead, and the "How was this answered?" panel shows why.
If the PC is offline, the site shows the team's written answers automatically.

Setup with **Open WebUI** (in Vercel → Settings → Environment Variables, then redeploy):
- `LLM_CHAT_URL=https://<your-open-webui-host>/api/chat/completions`
- `LLM_API_KEY=<Open WebUI API key>` (Open WebUI → Settings → Account → API keys)
- `LLM_MODEL=<model id exactly as Open WebUI shows it, e.g. llama3.1:8b>`

Your Open WebUI must be reachable from the internet over HTTPS (Tailscale Funnel or a Cloudflare Tunnel). Or use the gateway for plain Ollama: run `GATEWAY_TOKEN=<long random string> npm run gateway` on the PC, expose port 8787, and set `LLM_CHAT_URL=https://<tunnel-host>/v1/chat/completions` and `LLM_API_KEY=<GATEWAY_TOKEN>`.

To add a fact the AI may use, add a source with a short dated excerpt in `agent/fitcheck-agent.mjs` (or `lib/knowledge.js`), then run `npm run build:agent` and `npm test`.

## Changing the bot

1. Edit `agent/fitcheck-agent.mjs`, which holds all intents, phrases, responses, buttons, and sources.
2. Run `npm run build:agent`. This rebuilds the ZIP and `data/sources.js`.
3. Run `npm test`.
4. Restore the new ZIP in Dialogflow, or run `npm run push:agent`.

Site figures and their sources are in `public/assets/data.js` (keep them in step with the agent's sources). Pages: `index.html`, `compare.html`, `estimate.html`, `charging.html`; the chat widget is `public/assets/chat.js`.

## Demo script
1. Click **Ask Fit Check** (bottom right). It introduces itself → **Start the Fit Check** → answer up to 4 questions → show the verdict card.
2. The Fit Check steps are tagged **Fit Check step**: guided questions and fixed verdict cards.
3. Type something mid-quiz like "purple elephant". It asks the same question again and keeps your place.
4. Ask an off-topic question. The AI replies briefly and steers back, with no made-up facts.
5. Ask "how much is a Cybertruck?", then a follow-up like "and when does production end?". Open **sources** and **How was this answered?** to show the topic, the checked sources and the team's written answer the AI started from.

## File map
```
agent/fitcheck-agent.mjs   THE BOT: every intent, phrase, response, quiz rule, and source
agent/build-agent.mjs      builds FitCheck-Dialogflow-ES.zip + data/sources.js
agent/push-agent.mjs       backup uploader (Dialogflow API)
FitCheck-Dialogflow-ES.zip import this into Dialogflow ES
api/chat.js, api/health.js Vercel serverless functions
lib/                       pipeline, Dialogflow client, source library, local simulator, LLM + guardrails
public/                    the website (pages + assets/: site, chat widget, data, car drawings)
pc-gateway/                optional token-protected proxy for Ollama
tests/                     npm test
```
