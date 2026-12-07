# Guide schema (data/seed/*.json and generated guides)
Every claim-bearing item carries `ev` = { level: "tested"|"sourced"|"uncertain", url, quote }.
- tested: a human actually did it (only set by hand in seed files, never by the agent)
- sourced: official/credible page, and the quote was machine-found on the page
- uncertain: inferred, community-reported, quote not found, or page not fetchable

{
  slug, app, website, mode: "seed"|"live", generated_at, last_checked,
  verdict: { difficulty: "easy"|"moderate"|"hard"|"gated",
             time: { min_days, max_days, basis: "docs"|"community"|"inferred" },
             effort: "low"|"medium"|"high", summary, biggest_blocker, ev },
  path: [{ step, detail, owner: "agent"|"you"|"provider_wait", est, ev }],
  requirements: [{ item, required: true|false, note, ev }],
  scopes_gotchas: [{ text, ev }],
  if_blocked: [{ text, ev }],
  tested_notes: "what a human/agent actually attempted, and where it stopped",
  sources: [url]
}
