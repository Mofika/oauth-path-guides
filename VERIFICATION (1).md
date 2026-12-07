# Verification log

**Date checked:** 2026-12-07
**Method:** I took claims from the guides (live-generated: Asana, Notion, Calendly; curated: GitHub, Google, LinkedIn, Shopify), opened the official page that should support each one, and recorded whether the page confirms, contradicts, or is silent. Page reading was done with an AI assistant. **No provider portal setup has been completed yet**, so nothing here is ✅ *tested*, only ✅ *confirmed against an official page*.

**Legend:** ✅ confirmed by an official page · ❌ wrong, corrected · ❓ page is silent or only community sources (kept as a labelled estimate)

**Tally (28 claims, by main result):** ❌ 7 wrong and corrected · ✅ 16 confirmed · ❓ 5 unverified or estimates (rows 7, 15, 19, 21, and the "no review at all" inference in 23)

## Asana (live-generated, then curated)

| # | Claim in guide | Source checked | Result | Action |
|---|---|---|---|---|
| 1 | "Self-serve, no review required if distribution is set to Any workspace; instant connection" | developers.asana.com/docs/publish-your-app | ❌ The page says submission for review is required to make an app available to users in any Asana workspace beyond your own organization or dev environment. It is only optional for internal tools and testing. | Corrected the verdict. Added a prompt rule: gating/review claims must cite an official page and be reconciled against forum reports of review delays (the guide's source list included two Asana forum threads about slow review that it ignored). |
| 2 | Time "0–1 days" | Same page, "Review timelines" | ❌ Asana aims for an *initial response* within one week; apps with app components can take longer. | Re-estimated as roughly 1+ weeks for external distribution; the one-week target is from docs, the upper bound is inferred. |
| 3 | Granular scopes vs Full permissions; `forbidden_scopes` | developers.asana.com OAuth docs | ✅ Requesting an unregistered scope gives `forbidden_scopes`; at registration you toggle Full permissions or pick specific scopes; the default scope applies only to apps registered with Full permissions. The "mutually exclusive" wording came only from a third-party page, so the guide says either/or. | Upgraded to 📄 sourced in the Asana seed. |

## Notion (live-generated)

| # | Claim in guide | Source checked | Result | Action |
|---|---|---|---|---|
| 4 | Installation scope ("Any workspace") is set at creation and cannot be changed | developers.notion.com public-connections and oauth-integrations overview | ✅ Docs state it is set once at creation; to change it you create a new connection. | none |
| 5 | Security review is only for Marketplace listing; you can use a public integration without it | developers.notion.com public-integrations overview and authorization guide | ✅ Marketplace listing needs security review; docs say you can create and use a public connection without listing, and can start authorization without Marketplace review. | none |
| 6 | Rate limit ~3 requests/second per integration | developers.notion.com/reference/request-limits | ✅ Average of 3 rps per connection, bursts allowed. The guide is incomplete: there is also a per-workspace limit and a separate limit on data-source queries, and 529 responses should be retried like 429. | Add these to the Notion guide if it stays in the library. |
| 7 | Security review takes "5–10 days" | Notion docs read above | ❓ No review-time figure found in the official pages I read. The guide labelled it community-basis but tagged the step as sourced. | Kept as an estimate; relabel ❓. |
| 8 | Capabilities, not OAuth scopes | Notion public-connections page | ✅ Docs describe capability-based permissions (read/update/insert content) and the OAuth page picker. | none |
| 9 | Source list quality | The guide's "Sources" section | ❌ Process problem: sources included a 2FA help page, a phone-verification spam site, YouTube, and other people's generated guides for the same task (onrender.com / vercel.app guide sites). Citing those is circular. | Fixed in code: Tavily `exclude_domains` and "show only cited sources". |

## LinkedIn (curated)

| # | Claim in guide | Source checked | Result | Action |
|---|---|---|---|---|
| 10 | Basic sign-in and posting products are self-serve | learn.microsoft.com … /authentication/getting-access | ✅ "Open permissions" (Sign In with LinkedIn using OpenID Connect; Share on LinkedIn / `w_member_social`) are available to all developers via the Products tab. | Upgraded to 📄 sourced. |
| 11 | Most other APIs need approval or partner programs | Same page | ✅ Most permissions and partner programs need explicit LinkedIn approval; Advertising API must be approved; Sales Navigator needs SNAP partnership; Compliance is closed. | Upgraded to 📄 sourced; added Compliance (closed) and SNAP to gotchas. |
| 12 | App must be tied to a Company Page and verified | Community Management app review and marketing quick start (learn.microsoft.com) | ✅ Page association and a Page-verified app are listed prerequisites; the quick start says to create a LinkedIn Page first. | Upgraded. |
| 13 | Community Management is a gated program | Same pages and the partner support guide | ✅ Development tier then Standard tier; vetting survey within 21 days; Standard tier needs a screen recording and test credentials; rejected apps can't reapply (create a new app). | Upgraded; added to the guide. |
| 14 | Cited source for gating claims | Authentication overview page | ❌ Wrong citation: that page is a general overview (last updated 2023, still lists the deprecated `r_liteprofile`) and does not cover product gating. | Re-pointed citations to the getting-access page. |
| 15 | "7–60 days" | none official | ❓ No official time published. | Kept as an inferred estimate. |

## Shopify (curated)

| # | Claim in guide | Source checked | Result | Action |
|---|---|---|---|---|
| 16 | Public apps go through App Store review; screencast and test credentials needed | shopify.dev best-practices (the cited checklist URL now lands here) | ✅ Review preparation asks for setup instructions, a screencast, and valid test credentials for third-party platforms. | Upgraded to 📄 sourced. |
| 17 | Privacy policy required | Same page | ✅ Marked required for the listing. | Upgraded. |
| 18 | Billing through Shopify's billing | Same page | ✅ Best practice points to Shopify's billing system (App Store requirement 1.2). | Upgraded. |
| 19 | "Free Partner account / Partner Dashboard" | shopify.dev webhooks/subscribe page | ❓ Dev Dashboard (dev.shopify.com/dashboard) is where apps and webhook versions are managed; whether a Partner account is still required was not confirmed. | Guide now says Dev Dashboard; the Partner requirement is left unverified. |
| 20 | Mandatory GDPR/compliance webhooks | shopify.dev privacy-law-compliance and mandatory-webhooks | ✅ `customers/data_request`, `customers/redact`, `shop/redact` are required for App Store apps; missing or non-responding webhooks get the app rejected. | Upgraded to 📄 sourced. |
| 21 | "3–30 days" | none | ❓ No official time. | Kept as an inferred estimate. |
| 22 | Source URL | Cited "app-requirements-checklist" | ❌ It now resolves to the best-practices page. | Updated the URL and added the privacy-law and webhook pages. |

## GitHub (curated)

| # | Claim in guide | Source checked | Result | Action |
|---|---|---|---|---|
| 23 | OAuth App creation is self-serve; no review | docs.github.com creating-an-oauth-app | ✅ for the flow: the documented steps have no review step (name, homepage URL, callback URL, options, Register). ❓ "no review at all" is an inference from absence. | Kept "easy"; hands-on test still to do. |
| 24 | OAuth App tokens don't expire by default | Same page, step 10 | ❌ The page says "Expire user access tokens" is enabled by default for new OAuth apps. | Corrected the guide. My own seed claim was wrong. |
| 25 | Orgs can restrict third-party OAuth apps; owners approve | docs.github.com org approval and restrictions pages | ✅ With restrictions on, members must request owner approval. Enterprise-cloud docs say new orgs have restrictions on by default. | Upgraded to 📄 sourced; added the request path. |

## Google (curated)

| # | Claim in guide | Source checked | Result | Action |
|---|---|---|---|---|
| 26 | Restricted/sensitive scopes need verification; security assessment for server-side restricted data | restricted-scope-verification page and verification FAQ | ✅ Both confirmed; the assessment is annual, by a Google-approved third party (CASA); `gmail.send` is sensitive, `https://mail.google.com/` (IMAP/SMTP) is restricted. ❓ Which individual Gmail read scopes are restricted was not confirmed. | Upgraded; the read-scope list is left uncertain. |
| 27 | Unverified app caps; Testing-mode token expiry | support.google.com/cloud/answer/15549945 and OAuth overview | ✅ Testing: up to 100 test users, authorizations (and refresh tokens) expire after seven days. ✅ Unverified sensitive/restricted apps: lifetime cap of 100 new users that cannot be reset. | Upgraded. |

## Calendly (live-generated, then curated)

| # | Claim in guide | Source checked | Result | Action |
|---|---|---|---|---|
| 28 | PKCE required for native apps only; write scope includes read | developer.calendly.com creating-an-oauth-app and scopes | ❌ PKCE: docs say every OAuth app must use S256, not only native/mobile (the live guide was wrong). ✅ A write scope includes read; ✅ new apps get no access until scopes are requested. | Corrected in the Calendly seed. |

## Corrections and what they show
1. **Asana verdict was wrong while labelled 📄 sourced.** The quote check only proves text exists on a page; it does not prove the page supports the conclusion. Fix: gating and time claims must come from the provider's official domain, and the generator must search for contradicting evidence (review delays, rejection threads) before stating "no review".
2. **Source pollution** (Notion, Asana): search returned irrelevant pages and other generated guides. Fix: exclude domains; show only sources actually cited.
3. **Agent/human tagging:** the Calendly run tagged "log in" as agent-doable. Fix: a prompt rule plus a code check that login, account creation, and identity steps are always "you".
4. **Wrong seed claim (GitHub):** the draft said OAuth App tokens don't expire by default; GitHub's page says expiry is on by default. Fixed after reading the page.
5. **Calendly PKCE (live guide):** the guide said PKCE was mandatory for native apps and recommended for web; Calendly's docs require it for every OAuth app. Corrected in the seed.
6. **Stale citations** (LinkedIn, Shopify seeds): cited pages were wrong or had moved.

## Not verified
- All time ranges are estimates; none of these providers publishes them for every step.
- Calendly production plan or approval requirements; Google demo-video requirement; individual Gmail read-scope classification; Shopify Partner account requirement.
