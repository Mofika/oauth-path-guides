# OAuth Path: how hard is your provider OAuth app, really?

**Problem.** Developers building agents that act on a user's apps must register a *provider OAuth app* (client ID/secret, redirect URLs, scopes, branding) and, for many providers, pass review before outside users can connect. The form is easy; the unknowns (approval, timing, blockers) are the hard part.
**Solution.** A verdict-first guide per app: difficulty, time range, effort, biggest blocker, an ordered path where each step is tagged 🤖 agent can do / 👤 you must do / ⏳ provider wait, plus requirements, scope gotchas, fallbacks, and an evidence label on every claim. Type any app name or URL and an agent researches and generates a shareable guide live (`/guide/<slug>`).

## Live demo
- URL: `<ADD DEPLOYED LINK>`
- Curated seed guides, chosen for different challenges: **GitHub** (self-serve), **Google Gmail/Drive** (sensitive/restricted-scope verification), **LinkedIn** (gated products), **Shopify** (marketplace-style review).
- Live generation: try Calendly, Intercom, Asana, HubSpot, or anything else.

## Run locally
```bash
npm install
cp .env.example .env   # add GEMINI_API_KEY (never commit it)
npm start              # http://localhost:3000
```
Stack: Node/Express, plain HTML/JS, Anthropic API with the web search tool. Guides are cached as JSON files by slug (`data/live`), so links are shareable.

## How live generation works
1. Resolve app and research with targeted web searches (OAuth registration, app review, scopes, token behavior, rate limits, community rejection reports).
2. Model returns JSON in the schema (`schema.md`); each claim carries a source URL and a short verbatim quote.
3. **Verification pass (deterministic, not LLM):** the server re-fetches every cited URL and checks the quote exists on the page. Found → 📄 sourced. Not found, unfetchable, or no quote → ❓ uncertain. The agent can never self-assign ✅ tested.
4. Guide is saved and rendered. Failure shows an error and suggests the official name/URL.

## Key decisions
- **Verdict first, docs second.** Developers need "how hard, how long, what blocks me, what next", not more documentation.
- **Three evidence levels.** ✅ tested (a human did it), 📄 sourced (quote machine-confirmed on the cited page), ❓ uncertain. Time estimates are almost never official, so they carry a `basis` (docs/community/inferred) and are labelled estimates.
- **Agent/human split is explicit.** Agents handle forms, scaffolding, and drafting (privacy policy, scope justifications). Humans own identity, legal, payment, CAPTCHA, demo video, and review queues.
- **Scope cut:** no auth, no DB, no real provider approvals. Depth on a few apps over breadth.

## Tested vs sourced vs uncertain
See `VERIFICATION.md` for the claim-by-claim table. Seed guides were drafted from official docs and start as ❓ until checked; I upgraded only what I verified. Live guides have research only: **no agent actually clicks through provider portals yet.**

## Limitations / next steps
- Quote check fails on JS-rendered docs (falls back to ❓, which is conservative but can under-report).
- No browser-driven setup attempt; next step is a Playwright agent that registers apps on free portals (GitHub, Slack) and records fields/errors/where login or CAPTCHA stops it.
- Scaling to 100 apps: seed from the managed-OAuth-app directory, scheduled re-verification (re-run quote checks weekly, flag drift), staleness badges by `last_checked`, community correction reports, human review for the "gated" tier.
- Live results are cached forever; add TTL and a "regenerate" button.
