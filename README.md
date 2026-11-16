# Fit Check: an honest, rule-based Tesla chatbot for first-time buyers

Fit Check is a two-minute chat that tells first-time car buyers, honestly, whether a Tesla fits their life, which one, and what it would cost each month. It is a student prototype for a Kelley School of Business class project, not affiliated with Tesla.

**It is rule-based.** Every reply is hard-coded in a Dialogflow ES agent; the website only shows what Dialogflow returns. An optional "AI polish" switch (off by default, never used on the Fit Check itself) can reword topic answers using a model on our own PC.

## What's in the agent (`FitCheck-Dialogflow-ES.zip`)

59 intents, 506 training phrases, all with fixed text responses:

| Area | Intents |
|---|---|
| Start / navigation | Default Welcome (3 buttons: Start the Fit Check, Learn the EV basics first, Talk to a person), Default Fallback, menu.help, smalltalk.thanks_bye, human.handoff |
| EV basics and glossary | ev.basics, glossary.menu, glossary.kwh / range / level2 / supercharger / apr / lease |
| Cost | ev.why, cost.monthly, cost.overview, cost.tax_credit, cost.charging_vs_gas |
| Charging and range | charging.basics, charging.no_home, charging.away_from_home, charging.road_trip, range.basics, range.winter |
| Models, used, money | models.compare, buy.used, used.checklist, battery.warranty, insurance.tips, financing.no_credit, fsd.autopilot |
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
cp .env.example .env     # fill in DIALOGFLOW_PROJECT_ID and paste the whole key JSON into GOOGLE_CREDENTIALS
npm run dev              # http://localhost:3000, talking to your real Dialogflow agent
```
To work without Google at all, run `npm run dev:mock`. It uses a local simulator that runs the same intents, responses, and contexts. `npm test` walks every quiz path and checks that every button matches an intent.

## Step 4: GitHub → Vercel (free `*.vercel.app` URL)

```bash
git remote add origin https://github.com/<your-username>/fit-check.git
git push -u origin main
```
1. Create an **empty** GitHub repo first. This folder is already a git repo with a commit.
2. Go to https://vercel.com/new → import the repo → Framework: **Other**.
3. **Environment Variables:** `DIALOGFLOW_AGENT_TYPE=es`, `DIALOGFLOW_PROJECT_ID`, and `GOOGLE_CREDENTIALS` (the whole JSON). Add the `LLM_*` vars only if you use AI polish.
4. Deploy. Your site is `https://<project-name>.vercel.app`. Rename the project under Settings → General for a nicer URL.

## Optional: AI polish from your PC

The switch is **off by default**, so a visitor (or a grader) sees pure Dialogflow output unless they turn it on. When it's on:
- Quiz questions, the welcome message, and fallbacks are never rewritten (the agent marks them `"polish": false`).
- For other replies, your PC's model rewords the answer and checks it against the sources for that intent.
- `lib/guard.js` rejects the rewrite if it adds numbers, links, product or money terms, or drops the follow-up question. The original then shows instead.

Setup, either option:
- **Open WebUI:** `LLM_CHAT_URL=https://<your-open-webui-host>/api/chat/completions`, `LLM_API_KEY=<Open WebUI API key>`, `LLM_MODEL=<model name>`.
- **Gateway for Ollama:** run `GATEWAY_TOKEN=<long random string> npm run gateway` on the PC and expose port 8787 with Tailscale Funnel or a Cloudflare Tunnel. Then set `LLM_CHAT_URL=https://<tunnel-host>/v1/chat/completions` and `LLM_API_KEY=<GATEWAY_TOKEN>`.

## Changing the bot

1. Edit `agent/fitcheck-agent.mjs`, which holds all intents, phrases, responses, buttons, and sources.
2. Run `npm run build:agent`. This rebuilds the ZIP and `data/sources.js`.
3. Run `npm test`.
4. Restore the new ZIP in Dialogflow, or run `npm run push:agent`.

Site text and the home-screen buttons are in `public/config.js`.

## Demo script
1. Show the welcome message → click **Take the Fit Check quiz** → answer the 3 questions → show the result.
2. Open **How was this answered?** It shows the matched Dialogflow intent and the exact hard-coded response.
3. Type something mid-quiz like "purple elephant". The quiz fallback asks the same question again (the context is kept).
4. Ask an off-topic question. The Default Fallback answers.
5. Optional: turn on AI polish and compare the reworded answer with the original in the details panel.

## File map
```
agent/fitcheck-agent.mjs   THE BOT: every intent, phrase, response, quiz rule, and source
agent/build-agent.mjs      builds FitCheck-Dialogflow-ES.zip + data/sources.js
agent/push-agent.mjs       backup uploader (Dialogflow API)
FitCheck-Dialogflow-ES.zip import this into Dialogflow ES
api/chat.js, api/health.js Vercel serverless functions
lib/                       pipeline, Dialogflow client, local simulator, optional LLM + guardrails
public/                    the website
pc-gateway/                optional token-protected proxy for Ollama
tests/                     npm test
```
