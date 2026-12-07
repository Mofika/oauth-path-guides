import 'dotenv/config';
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const MODEL = process.env.MODEL || 'gemini-3.5-flash-lite';
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;
const DIRS = ['data/seed', 'data/live'].map(d => path.join(__dirname, d));

// Domains that polluted results in testing: video sites, phone-verification spam,
// and other generated guides (circular sources).
const EXCLUDE_DOMAINS = ['youtube.com', 'pvapins.com', 'vercel.app', 'onrender.com', 'hrudvibandla.com'];

const slugify = s => s.toLowerCase().replace(/https?:\/\/(www\.)?/, '').replace(/\.(com|io|org|net|co)(\/.*)?$/, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

async function readGuide(slug) {
  for (const d of DIRS) {
    try { return JSON.parse(await fs.readFile(path.join(d, slug + '.json'), 'utf8')); } catch {}
  }
  return null;
}

app.get('/api/guides', async (_, res) => {
  const out = [];
  for (const d of DIRS) {
    for (const f of await fs.readdir(d).catch(() => [])) {
      if (!f.endsWith('.json')) continue;
      const g = JSON.parse(await fs.readFile(path.join(d, f), 'utf8'));
      out.push({ slug: g.slug, app: g.app, mode: g.mode, difficulty: g.verdict?.difficulty, time: g.verdict?.time });
    }
  }
  res.json(out);
});
app.get('/api/guide/:slug', async (req, res) => {
  const g = await readGuide(req.params.slug.replace(/[^a-z0-9-]/g, ''));
  g ? res.json(g) : res.status(404).json({ error: 'not found' });
});
app.get('/guide/:slug', (_, res) => res.sendFile(path.join(__dirname, 'public/guide.html')));

const SYSTEM = `You write an OAuth-app setup guide for developers building AI agents whose END USERS connect the target app.
You are given SOURCES (search results already gathered). Each is labelled OFFICIAL (provider's own domain) or THIRD-PARTY. Use ONLY these sources. Cover: (1) how to create an OAuth app, (2) app review/verification/marketplace requirements, (3) scopes and which are sensitive/restricted, (4) token lifetime/refresh behavior, (5) rate limits, (6) developer terms, (7) community reports of rejections and review times.
Rules:
- Return ONLY one JSON object, no prose, matching the schema below.
- Every item with an "ev" must have ev.url (EXACTLY one of the source URLs given) and ev.quote (a SHORT verbatim excerpt, <=25 words, copied exactly from that source's text). If no source supports the claim, set level "uncertain", ev.url "" and ev.quote "".
- Claims about review requirements, gating, distribution, or timelines MUST cite an OFFICIAL source. Never write "no review needed" or "instant" unless an OFFICIAL source says so AND no source says review is required for external users. If sources conflict (e.g. docs say review is required but a tutorial says it is not, or forum threads report review delays), follow the OFFICIAL source and mention the delays/conflict in if_blocked.
- ev.level is "sourced" or "uncertain" only. Never claim "tested".
- Time estimates are rarely official. If not stated in an OFFICIAL source, time.basis must be "community" or "inferred" and the ev level "uncertain".
- owner: "agent" only for things an agent can really do via API/browser (fill forms, scaffold code, draft privacy policy, draft scope justifications). Logging in, creating accounts, verifying email, accepting terms, identity, payments, legal, CAPTCHA, business verification, and recording demo videos are ALWAYS "you". Review queues are "provider_wait".
- If the sources show the app has no OAuth or no public developer program, say so in verdict.summary, set difficulty "gated", and keep other arrays short. Do not invent.
Schema:
{"app":"","website":"","verdict":{"difficulty":"easy|moderate|hard|gated","time":{"min_days":0,"max_days":0,"basis":"docs|community|inferred"},"effort":"low|medium|high","summary":"","biggest_blocker":"","ev":{}},
"path":[{"step":"","detail":"","owner":"agent|you|provider_wait","est":"","ev":{}}],
"requirements":[{"item":"","required":true,"note":"","ev":{}}],
"scopes_gotchas":[{"text":"","ev":{}}],"if_blocked":[{"text":"","ev":{}}],
"sources":[""]}
ev shape: {"level":"sourced|uncertain","url":"","quote":""}`;

function extractJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < 0) throw new Error('no JSON in model output');
  return JSON.parse(text.slice(a, b + 1));
}
const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/[“”"’']/g, '').trim();
const host = u => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };

// Heuristic: a source is "official" if its hostname contains the app's name token
// (asana.com, developers.notion.com, developer.calendly.com, shopify.dev, ...).
function officialToken(query) {
  const t = slugify(query).split('-')[0];
  return t.length >= 3 ? t : '';
}
const isOfficial = (url, token) => !!token && host(url).includes(token);

// ---------- Research: Tavily search (free tier) ----------
async function tavily(q) {
  if (!process.env.TAVILY_API_KEY) throw new Error('Server has no TAVILY_API_KEY configured');
  const r = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
    body: JSON.stringify({ query: q, max_results: 5, search_depth: 'basic', exclude_domains: EXCLUDE_DOMAINS }),
    signal: AbortSignal.timeout(20000)
  });
  if (!r.ok) throw new Error(`Search API error ${r.status}`);
  return (await r.json()).results || [];
}

async function gather(query, emit) {
  const queries = [
    `${query} developer docs create OAuth app`,
    `${query} app review verification requirements publish distribute`,
    `${query} OAuth scopes permissions`,
    `${query} API token expiry refresh token rate limits`,
    `${query} OAuth app rejected review taking too long developers`,   // looks for counter-evidence
    `${query} developer docs submit app for review required any workspace`
  ];
  const sources = new Map();
  let done = 0, firstErr = null;
  await Promise.all(queries.map(async q => {
    try {
      for (const r of await tavily(q)) if (r.url && !sources.has(r.url)) sources.set(r.url, r.content || '');
    } catch (e) { firstErr = firstErr || e; }
    emit('progress', `Searched ${++done}/${queries.length}: ${q}`);
  }));
  if (!sources.size) throw firstErr || new Error('No search results found. Try the official app name or its developer-docs URL.');
  return sources;
}

// ---------- Verification ----------
function collectEvItems(obj) {
  const items = [];
  (function walk(o, parent) {
    if (Array.isArray(o)) return o.forEach(x => walk(x, parent));
    if (o && typeof o === 'object') {
      if (o.ev && typeof o.ev === 'object') items.push(o);
      for (const [k, v] of Object.entries(o)) if (k !== 'ev') walk(v, o);
    }
  })(obj);
  return items;
}
const textOf = o => [o.step, o.detail, o.text, o.item, o.note, o.summary, o.biggest_blocker, o.est].filter(Boolean).join(' ');

// 1) The quote must really appear on the page (or in the retrieved snippet).
async function verifyEvidence(obj, snippets, emit) {
  const cache = new Map();
  let ok = 0, bad = 0;
  for (const item of collectEvItems(obj)) {
    const ev = item.ev;
    if (ev.level === 'tested') ev.level = 'uncertain';
    if (!ev.url || !ev.quote) { ev.level = 'uncertain'; continue; }
    if (!snippets.has(ev.url)) { ev.level = 'uncertain'; ev.note = 'Cited URL was not among the retrieved sources.'; bad++; continue; }
    const q = norm(ev.quote);
    if (norm(snippets.get(ev.url)).includes(q)) { ev.level = 'sourced'; ok++; continue; }
    try {
      if (!cache.has(ev.url)) {
        const r = await fetch(ev.url, { signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'Mozilla/5.0 oauth-guide-verifier' } });
        const html = await r.text();
        cache.set(ev.url, norm(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ')));
      }
      if (cache.get(ev.url).includes(q)) { ev.level = 'sourced'; ok++; }
      else { ev.level = 'uncertain'; ev.note = 'Quote not found on the page (may be JS-rendered or paraphrased).'; bad++; }
    } catch { ev.level = 'uncertain'; ev.note = 'Could not fetch source to verify.'; bad++; }
  }
  emit('progress', `Verification pass: ${ok} claims confirmed against source text, ${bad} downgraded to uncertain`);
}

// 2) Quote-match proves text exists, not that the claim is right. Gating/review/time claims
//    additionally need an OFFICIAL source, otherwise they are downgraded.
const GATING = /review|approv|verif|gated|marketplace|directory|distribut|public app|instant|no review|\bdays?\b|\bweeks?\b|wait/i;
function enforceOfficial(guide, token, emit) {
  let n = 0;
  for (const item of collectEvItems(guide)) {
    const isVerdict = item === guide.verdict;
    if (!(isVerdict || GATING.test(textOf(item)))) continue;
    if (item.ev.level === 'sourced' && !isOfficial(item.ev.url, token)) {
      item.ev.level = 'uncertain';
      item.ev.note = 'Review/gating/timing claim backed only by a non-official source.';
      n++;
    }
  }
  if (n) emit('progress', `Downgraded ${n} review/timing claims lacking an official source`);
}

// 3) Hard rule: identity/login/account steps are never "agent can do".
const HUMAN_ONLY = /\blog ?in\b|\bsign ?(in|up)\b|create (an? )?(\w+ )?account|verify (your )?email|accept (the )?terms|captcha|2fa|two-factor|business verification|demo video|record(ing)? a video/i;
function fixOwners(guide) {
  for (const s of guide.path || []) {
    if (s.owner === 'agent' && HUMAN_ONLY.test(`${s.step} ${s.detail}`)) s.owner = 'you';
  }
}

// 4) Only list sources that were actually cited.
function citedSourcesOnly(guide, snippets) {
  const cited = new Set();
  for (const item of collectEvItems(guide)) if (item.ev.url && snippets.has(item.ev.url)) cited.add(item.ev.url);
  guide.sources = [...cited];
}

async function draft(query, snippets, token) {
  // OFFICIAL sources first so they survive the cut-off.
  const ordered = [...snippets].sort((a, b) => Number(isOfficial(b[0], token)) - Number(isOfficial(a[0], token)));
  const bundle = ordered.slice(0, 25)
    .map(([url, text], i) => `[${i + 1}] ${isOfficial(url, token) ? 'OFFICIAL' : 'THIRD-PARTY'} ${url}\n${text.slice(0, 1500)}`).join('\n\n');
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Target app: ${query}. Today is ${new Date().toISOString().slice(0, 10)}.\n\nSOURCES:\n${bundle}`,
        config: { systemInstruction: SYSTEM, temperature: 0.2, responseMimeType: 'application/json' }
      });
      return extractJson(response.text || '');
    } catch (e) {
      lastErr = e;
      if (/429|RESOURCE_EXHAUSTED/.test(String(e.message))) break; // quota: retrying won't help
    }
  }
  throw lastErr;
}

app.post('/api/generate', async (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  const emit = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
  try {
    const query = String(req.body.query || '').trim().slice(0, 200);
    if (!query) throw new Error('Enter an app name or website');
    if (!ai) throw new Error('Server has no GEMINI_API_KEY configured');
    const slug = slugify(query);
    const existing = await readGuide(slug);
    if (existing) { emit('progress', 'Found existing guide'); emit('done', { slug }); return res.end(); }

    const token = officialToken(query);
    emit('progress', `Resolving "${query}" and searching the web…`);
    const snippets = await gather(query, emit);
    const nOfficial = [...snippets.keys()].filter(u => isOfficial(u, token)).length;
    emit('progress', `Reading ${snippets.size} sources (${nOfficial} official) and drafting the guide…`);
    const guide = await draft(query, snippets, token);
    emit('progress', 'Verifying quotes against the cited pages…');
    await verifyEvidence(guide, snippets, emit);
    enforceOfficial(guide, token, emit);
    fixOwners(guide);
    citedSourcesOnly(guide, snippets);
    const date = new Date().toISOString().slice(0, 10);
    Object.assign(guide, { slug, mode: 'live', generated_at: date, last_checked: date,
      tested_notes: 'Live agent research only. Nothing was attempted in the provider portal.' });
    await fs.writeFile(path.join(DIRS[1], slug + '.json'), JSON.stringify(guide, null, 2));
    emit('done', { slug });
  } catch (e) {
    const m = String(e.message || '');
    emit('error', { message: /429|RESOURCE_EXHAUSTED/.test(m)
      ? 'Live generation is temporarily out of API quota. Please try a curated guide from the library.'
      : (m.slice(0, 200) || 'Generation failed. Try the app\'s official name or developer-docs URL.') });
  }
  res.end();
});

app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));