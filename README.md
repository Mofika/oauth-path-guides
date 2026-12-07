# OAuth Path: how hard is your provider OAuth app, really?

**Problem.** A developer building an agent that acts on a user's apps must register a *provider OAuth app* (client ID/secret, redirect URLs, scopes, branding) and, for many providers, pass review before outside users can connect. The form is easy; the unknowns (is there a review, how long, what blocks me) are the hard part.

**Solution.** A verdict-first guide per app: difficulty, time range, effort, biggest blocker, an ordered path where each step is tagged 🤖 agent can do / 👤 you must do / ⏳ provider wait, plus requirements, scope gotchas, fallbacks, and an evidence label on every claim. Type any app name or URL and an agent researches and generates a shareable guide live at `/guide/<slug>`.

## Live demo
- **App:** https://oauth-path-guides.onrender.com/ (free Render tier: the first load after idle can take 30-60 seconds)
- **Repo:** https://github.com/Mofika/oauth-path-guides
- **Curated guides (different setup challenges):**
  - **GitHub**: easy, self-serve, org owners may need to approve
  - **Calendly**: easy, self-serve, PKCE required, credentials shown once
  - **Asana**: moderate, review required to distribute beyond your own org
  - **Shopify**: moderate, App Store review plus mandatory compliance webhooks
  - **Google (Gmail/Drive)**: hard, sensitive/restricted-scope verification and an annual security assessment
  - **LinkedIn**: gated, most APIs need approval or a partner program
- **Live generation:** try an app that is not in the library (HubSpot, Intercom, Notion, Zoom, anything).

## Run locally
```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm start                # http://localhost:3000
```
`.env` (never commit it):
```
GEMINI_API_KEY=...       # writes the guide
TAVILY_API_KEY=...       # web search (free tier)
MODEL=gemini-3.5-flash-lite
```
Stack: Node/Express, plain HTML/JS, Gemini for drafting, Tavily for search. Guides are JSON files (`data/seed` curated, `data/live` generated) validated against `schema.md`.

## How live generation works
1. **Search.** Six targeted Tavily searches: developer docs, review/verification, scopes, token and rate limits, rejection reports, and a deliberate search for counter-evidence ("review required", "review taking too long"). Known junk domains are excluded.
2. **Draft.** Gemini sees only the retrieved sources (labelled OFFICIAL or THIRD-PARTY by domain) and returns JSON. Each claim carries a source URL and a short verbatim quote.
3. **Verify (code, not the model):**
   - the quote must appear in the retrieved text or on the re-fetched page, otherwise the claim becomes ❓ uncertain;
   - claims about review, gating, distribution or timing need an OFFICIAL source, otherwise they are downgraded;
   - login, account and identity steps are forced to "👤 you must do";
   - only sources actually cited are listed.
4. **Save and render** the guide. The agent can never label anything ✅ tested.

## Key decisions
- **Verdict first, docs second.** Developers need "how hard, how long, what blocks me, what next", not more documentation.
- **Three evidence levels.** ✅ tested (a human did it), 📄 sourced (official page read and checked), ❓ uncertain. Time estimates are almost never official, so they carry a `basis` (docs / community / inferred) and are shown as estimates.
- **Agent/human split is explicit.** Agents scaffold code and draft copy (privacy policy, scope justifications). Humans own logins, identity, legal, payment, CAPTCHA, demo videos and review queues.
- **Code checks the model.** A model grading its own claims is not evidence, so quote matching and the official-source rule are deterministic.
- **Scope cut.** No auth, no database, no real provider approvals. A few well-checked guides plus live generation, rather than 100 shallow ones.
- **Search choice.** Gemini's built-in search tool had no free quota on my account (HTTP 429), so research uses Tavily and Gemini only writes the guide.

## What I checked, corrected, and could not verify
Full table: [`VERIFICATION.md`](VERIFICATION.md). I read the official pages behind a sample of claims from the live and curated guides (page reads, not portal setups).

**Corrected**
- **Asana (live guide):** said no review was needed for "Any workspace". Asana's docs say submission is required to reach any workspace beyond your own organization, with a first-response target of about a week. It was labelled 📄 sourced, which showed that a matching quote does not prove a claim is right. That led to the official-source rule above.
- **Calendly (live guide):** said PKCE was required only for native apps. The docs require PKCE (S256) for every OAuth app.
- **GitHub (my own seed draft):** said OAuth App tokens don't expire by default. The docs say "Expire user access tokens" is on by default.
- **LinkedIn / Shopify (seed):** cited the wrong or moved pages; re-pointed to the correct ones. Shopify's Partner Dashboard wording became Dev Dashboard.
- **Notion / Asana (live):** source lists included a 2FA help page, a phone-verification spam site, and other generated guides. Fixed with domain exclusions and cited-sources-only.

**Confirmed against official docs (examples):** Notion installation scope cannot be changed after creation, and security review is only for Marketplace listing; Google Testing mode caps at 100 test users with seven-day authorization expiry; Google restricted data on a server needs an annual third-party assessment; LinkedIn open permissions are self-serve and most others need approval; Shopify rejects apps missing the mandatory compliance webhooks; GitHub org owners can restrict OAuth apps.

**Could not verify (kept as ❓)**
- Every time range. None of these providers publishes review times for all steps, so ranges are labelled inferred estimates.
- Whether Calendly production apps need a paid plan or any approval.
- Which individual Gmail read scopes are restricted; whether Google requires a demo video.
- Whether Shopify still requires a separate Partner account.
- Asana rate-limit details and community reports of slow reviews.

**Tested hands-on:** nothing yet. No provider portal setup has been completed, so no claim is marked ✅ tested. Next step: register a GitHub OAuth app and record fields, time and where an agent would have to stop.

## Limitations
- Live-generated guides are saved to the server's disk; on the free Render tier they are lost when the service restarts or sleeps. Curated guides live in the repo and persist. Durable shareable live links would need storage (database or blob store).
- The quote check cannot read JavaScript-rendered pages, so it can under-report 📄 sourced claims (conservative).
- "Official source" is a domain-name heuristic, and the review/timing downgrade is keyword-based, so it can occasionally downgrade harmless claims.
- Quote-match proves text exists on a page, not that the guide's conclusion is correct. Human review of gating claims is still needed.
- Search results can be thin for obscure apps; the guide then shows more ❓ and shorter sections instead of inventing detail.
- Public live generation can spend API quota; it should be rate-limited before wider use.

## Next steps (scaling to 100 apps)
- Seed the list from the managed-OAuth-app directory and run generation as a batch with human review for the "gated" tier.
- Re-run quote checks weekly, flag drift, and show staleness badges from `last_checked`.
- A Playwright agent that registers apps on free portals and records fields, errors and the exact point where login, 2FA or CAPTCHA stops it, to earn ✅ tested.
- A contradiction pass for every gating claim, a "regenerate" button, and community correction reports.
