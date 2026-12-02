// /api/funding.js — the funding engine behind Find funding (demo account while it is tested). Signed-in users only.
// POST { action, ... }
//   funds  { area, what:[keys], size, type }            → { funds:[...] }   Vorlana's own funder list, matched to the organisation
//   peers  { names:[...], self }                        → { funders:[...] } who has funded charities like you (360Giving open grants data)
//   gov    { what:[keys], area }                        → { open:[...], won:[...] }  open public contracts, and who won big ones nearby
//   trusts { area, limit }                              → { trusts:[...] }  grant-making charities from the register (table funding_grantmakers)
//   watch  { saved:[{funder,programme,url}], what, area, since } → { alerts:[...] }  has a saved fund closed; any new public contracts
// Data credits: 360Giving and its publishers (CC BY 4.0); Contracts Finder (Open Government Licence); Charity Commission register.
const seed = require('./_lib/funding-seed.js');
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const API360 = 'https://api.threesixtygiving.org/api/v1';
const CF = 'https://www.contractsfinder.service.gov.uk';
const UA = 'Vorlana/1.0 (+https://www.vorlana.com; hello@vorlana.com)';
const DAY = 864e5;

async function sb(path, opts = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...opts, headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Accept: 'application/json', ...(opts.headers || {}) } });
  const t = await r.text(); let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { b = t; }
  if (!r.ok) throw new Error(`${path.split('?')[0]} ${r.status}`);
  return b;
}
async function authed(req) {
  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok || !SUPABASE_URL) return false;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${tok}` } }).catch(() => null);
  return !!(r && r.ok);
}
async function timed(url, opts, ms) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms || 12000);
  try { return await fetch(url, Object.assign({ signal: c.signal }, opts || {})); } finally { clearTimeout(t); }
}
let last360 = 0;
async function get360(url) {                                   // 360Giving allows 2 requests a second
  const wait = Math.max(0, last360 + 550 - Date.now()); last360 = Date.now() + wait;
  if (wait) await new Promise(r => setTimeout(r, wait));
  try {
    let r = await timed(url, { headers: { Accept: 'application/json', 'User-Agent': UA } }, 15000);
    if (r.status === 429) { await new Promise(x => setTimeout(x, 1200)); r = await timed(url, { headers: { Accept: 'application/json', 'User-Agent': UA } }, 15000); }
    return r.ok ? await r.json() : null;
  } catch (e) { return null; }
}
async function cacheGet(key, maxAge) {
  try { const r = ((await sb(`funding_cache?key=eq.${encodeURIComponent(key)}&select=data,updated_at&limit=1`)) || [])[0]; return r && Date.now() - new Date(r.updated_at).getTime() < maxAge ? r.data : null; } catch (e) { return null; }
}
async function cachePut(key, data) {
  try { await sb('funding_cache?on_conflict=key', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ key, data, updated_at: new Date().toISOString() }]) }); } catch (e) { /* the cache is optional */ }
}
const simple = s => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const money = n => Math.round(+n || 0);
function median(a) { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; }

// ── who funds charities like you ───────────────────────────────
async function orgIdFor(name) {
  const n = String(name || '').trim();
  if (/^[A-Z]{2}-[A-Z0-9]+-/.test(n)) return { orgId: n, name: n };                     // already an organisation ID
  if (/^\d{6,8}$/.test(n)) return { orgId: 'GB-CHC-' + n, name: n };                    // a charity number
  const q = encodeURIComponent(JSON.stringify({ q0: { query: n, limit: 5 } }));
  for (const base of ['https://findthatcharity.uk/reconcile', 'https://findthatcharity.uk/api/v1/reconcile']) {
    let r = null; try { const x = await timed(`${base}?queries=${q}`, { headers: { Accept: 'application/json', 'User-Agent': UA } }, 10000); r = x.ok ? await x.json() : null; } catch (e) { r = null; }
    const res = r && r.q0 && Array.isArray(r.q0.result) ? r.q0.result : [];
    const best = res.find(x => x.match) || res.find(x => simple(x.name) === simple(n)) || res.find(x => (x.score || 0) >= 80);
    if (best && best.id) return { orgId: String(best.id), name: best.name || n };
  }
  return null;
}
async function received(orgId) {
  const id = encodeURIComponent(orgId);
  const head = await get360(`${API360}/org/${id}/grants_received/?limit=1`);
  if (!head || typeof head.count !== 'number') return null;
  const total = head.count, take = Math.min(300, total);
  if (!take) return [];
  const page = await get360(`${API360}/org/${id}/grants_received/?limit=${take}&offset=${Math.max(0, total - take)}`);
  return (page && page.results) || [];
}
// peers: [{ name, grants:[...] }] → the funders behind them, the ones that funded most of them first
function funderTable(peers, sinceIso) {
  const by = {}, peerKeys = new Set(peers.map(p => simple(p.name)));
  peers.forEach(p => (p.grants || []).forEach(g => {
    const d = g.data || g, f = (d.fundingOrganization || [])[0] || {}, date = String(d.awardDate || '').slice(0, 10);
    if (!f.name || (sinceIso && date && date < sinceIso)) return;
    if (peerKeys.has(simple(f.name))) return;
    const k = String(f.id || simple(f.name));
    const row = by[k] || (by[k] = { name: f.name, orgId: String(f.id || ''), peers: {}, grants: 0, total: 0, amounts: [], last: '', examples: [] });
    const amt = money(d.amountAwarded);
    row.peers[p.name] = (row.peers[p.name] || 0) + 1; row.grants++; row.total += amt; if (amt > 0) row.amounts.push(amt);
    if (date > row.last) row.last = date;
    row.examples.push({ recipient: p.name, title: String(d.title || '').slice(0, 120), amount: amt, date });
  }));
  return Object.keys(by).map(k => {
    const r = by[k]; r.examples.sort((a, b) => (a.date < b.date ? 1 : -1));
    return { name: r.name, orgId: r.orgId, peers: Object.keys(r.peers).length, peerNames: Object.keys(r.peers), grants: r.grants, total: r.total, typical: median(r.amounts), last: r.last,
      examples: r.examples.slice(0, 3), source: r.orgId ? 'https://grantnav.threesixtygiving.org/org/' + r.orgId : 'https://grantnav.threesixtygiving.org' };
  }).sort((a, b) => (b.peers - a.peers) || (a.last < b.last ? 1 : -1) || (b.grants - a.grants));
}
async function actPeers(body) {
  const names = [...new Set((Array.isArray(body.names) ? body.names : []).map(s => String(s || '').trim()).filter(Boolean))].slice(0, 6);
  if (!names.length) return { ok: true, funders: [], peers: [] };
  const key = 'peers:' + names.map(simple).sort().join('|').slice(0, 400);
  const hit = await cacheGet(key, 7 * DAY); if (hit) return Object.assign({ ok: true, cached: true }, hit);
  const peers = [];
  for (const n of names) {
    const o = await orgIdFor(n);
    if (!o) { peers.push({ asked: n, found: false }); continue; }
    const g = await received(o.orgId);
    // a charity number was typed: take the charity's name from its own grants
    let name = o.name;
    if (g && g.length && (name === n) && /^[\dA-Z-]+$/i.test(n.replace(/\s/g, ''))) { const r0 = (((g[g.length - 1].data || g[g.length - 1]).recipientOrganization) || [])[0]; if (r0 && r0.name) name = String(r0.name).slice(0, 120); }
    peers.push({ asked: n, name, orgId: o.orgId, found: !!g, grants: g || [] });
  }
  const since = new Date(Date.now() - 5 * 365 * DAY).toISOString().slice(0, 10);
  const funders = funderTable(peers.filter(p => p.found), since).slice(0, 25);
  const out = { funders, peers: peers.map(p => ({ asked: p.asked, name: p.name || p.asked, found: !!p.found, grants: (p.grants || []).length })), credit: 'Grant data from 360Giving and its publishers (CC BY 4.0)' };
  if (funders.length) await cachePut(key, out);
  return Object.assign({ ok: true }, out);
}

// ── public contracts (Contracts Finder) ────────────────────────
const KEYWORDS = { employability: ['employment support', 'skills training'], young: ['youth services', 'young people'], wellbeing: ['mental health', 'wellbeing'], older: ['older people'], housing: ['homelessness', 'housing support'],
  justice: ['rehabilitation', 'offender'], migrants: ['refugee'], disability: ['disability support'], community: ['community support', 'voluntary sector'], arts: ['arts'], digital: ['digital inclusion'],
  circular: ['reuse', 'repair'], growing: ['community food'], environment: ['environment'] };
function keywordsFor(what) { const out = []; (what || []).forEach(k => (KEYWORDS[k] || []).forEach(w => { if (!out.includes(w)) out.push(w); })); return out.slice(0, 3); }
async function cfSearch(criteria, size) {
  try {
    const r = await timed(`${CF}/api/rest/2/search_notices/json`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA }, body: JSON.stringify({ searchCriteria: criteria, size: size || 20 }) }, 15000);
    if (r.status === 403) return { limited: true, items: [] };
    if (!r.ok) return { failed: r.status, items: [] };
    const j = await r.json();
    return { items: ((j && j.noticeList) || []).map(x => x.item || x).filter(Boolean) };
  } catch (e) { return { failed: 'network', items: [] }; }
}
const noticeUrl = id => `${CF}/notice/${encodeURIComponent(id)}`;
function valueText(n) { const lo = money(n.valueLow), hi = money(n.valueHigh); return hi && lo && hi !== lo ? '£' + lo.toLocaleString('en-GB') + ' to £' + hi.toLocaleString('en-GB') : (hi || lo) ? '£' + (hi || lo).toLocaleString('en-GB') : ''; }
async function actGov(body) {
  const region = seed.regionFor(body.area || ''), kws = keywordsFor(body.what);
  if (!kws.length) return { ok: true, open: [], won: [], note: 'Tick what you do in your details first.' };
  const key = 'gov:' + simple(region) + ':' + kws.join(',');
  const hit = await cacheGet(key, DAY); if (hit) return Object.assign({ ok: true, cached: true }, hit);
  const seen = {}, open = []; let limited = false, failed = false;
  for (const kw of kws) {
    const c = { types: ['Contract'], statuses: ['Open'], keyword: kw }; if (region) c.regions = region;
    const r = await cfSearch(c, 15); limited = limited || !!r.limited; failed = failed || !!r.failed;
    r.items.forEach(n => { if (!n.id || seen[n.id]) return; seen[n.id] = 1; open.push({ id: n.id, title: n.title || '', buyer: n.organisationName || '', deadline: String(n.deadlineDate || '').slice(0, 10), value: valueText(n), region: n.regionText || n.region || '', vcse: !!n.isSuitableForVco, url: noticeUrl(n.id), about: String(n.description || '').replace(/\s+/g, ' ').slice(0, 260), keyword: kw }); });
    if (limited) break;
  }
  const today = new Date().toISOString().slice(0, 10);
  const live = open.filter(o => !o.deadline || o.deadline >= today).sort((a, b) => (a.deadline || '9') < (b.deadline || '9') ? -1 : 1).slice(0, 8);
  // who won sizeable contracts here in the last year: firms and providers that may need local delivery partners
  let won = [];
  if (!limited) {
    const c = { types: ['Contract'], statuses: ['Awarded'], awardedFrom: new Date(Date.now() - 365 * DAY).toISOString(), valueFrom: 250000, keyword: kws[0] }; if (region) c.regions = region;
    const r = await cfSearch(c, 40); limited = limited || !!r.limited;
    const by = {};
    r.items.forEach(n => { const s = String(n.awardedSupplier || '').trim(); if (!s || s.length > 140) return; const k = simple(s); const v = money(n.awardedValue || n.valueHigh || n.valueLow);
      if (!by[k] || v > by[k].value) by[k] = { supplier: s, buyer: n.organisationName || '', title: n.title || '', value: v, date: String(n.awardedDate || '').slice(0, 10), url: noticeUrl(n.id), vcse: !!n.awardedToVcse }; });
    won = Object.keys(by).map(k => by[k]).sort((a, b) => b.value - a.value).slice(0, 10);
  }
  const out = { open: live, won, region, keywords: kws, limited, failed, credit: 'Contains public sector information from Contracts Finder, licensed under the Open Government Licence v3.0' };
  if (!limited && !failed) await cachePut(key, out);
  return Object.assign({ ok: true }, out);
}

// ── grant-making trusts from the register ──────────────────────
async function actTrusts(body) {
  const words = String(body.area || '').toLowerCase().split(/,|\band\b|&|\//).map(s => s.trim().replace(/[^a-z ]/g, '')).filter(s => s.length > 3).slice(0, 4);
  if (!words.length) return { ok: true, trusts: [], note: 'Add where you deliver first.' };
  const or = words.map(w => `areas.ilike.*${encodeURIComponent(w)}*`).join(',');
  let rows;
  try { rows = await sb(`funding_grantmakers?or=(${or})&spending=gte.5000&spending=lte.5000000&order=spending.desc&limit=${Math.min(60, +body.limit || 40)}&select=charity_number,name,spending,income,website,areas,what,postcode`); }
  catch (e) { return { ok: true, trusts: [], notLoaded: true }; }
  return { ok: true, trusts: rows || [], credit: 'Charity Commission for England and Wales, register of charities' };
}

// ── watch: has anything changed since yesterday ────────────────
function safeUrl(u) {
  let p; try { p = new URL(u); } catch (e) { return null; }
  if (!/^https?:$/.test(p.protocol)) return null;
  const h = p.hostname.toLowerCase();
  if (h === 'localhost' || /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h.endsWith('.local') || h.endsWith('.internal') || h.startsWith('[')) return null;
  return p;
}
const CLOSED = /applications? (are|is) (now |currently )?closed|(now |currently )?closed (to|for) (new )?applications|not (currently |now )?accepting (new )?applications|(fund|programme|round) (is|has) (now )?closed|deadline has (now )?passed|applications have (now )?closed|temporarily clos/i;
function looksClosed(text) { const m = CLOSED.exec(String(text || '')); return m ? String(text).slice(Math.max(0, m.index - 60), m.index + 120).replace(/\s+/g, ' ').trim() : ''; }
function visible(html) { return String(html || '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' '); }
async function actWatch(body) {
  const alerts = [];
  const saved = (Array.isArray(body.saved) ? body.saved : []).slice(0, 12);
  await Promise.all(saved.map(async s => {
    const u = safeUrl(String(s.url || '')); if (!u) return;
    try { const r = await timed(u.href, { redirect: 'follow', headers: { 'User-Agent': UA, Accept: 'text/html,*/*;q=0.5' } }, 8000); if (!r.ok) return;
      const why = looksClosed(visible(await r.text()).slice(0, 30000));
      if (why) alerts.push({ lvl: 'amber', kind: 'closed', text: 'A fund you saved may have closed: ' + String(s.funder || s.programme || 'a saved fund').slice(0, 80) + '. Check their page before you spend time on it.', url: u.href });
    } catch (e) { /* a page that will not open is not news */ }
  }));
  const kws = keywordsFor(body.what), region = seed.regionFor(body.area || '');
  if (kws.length) {
    const since = /^\d{4}-\d{2}-\d{2}/.test(String(body.since || '')) ? new Date(body.since) : new Date(Date.now() - 7 * DAY);
    const c = { types: ['Contract'], statuses: ['Open'], keyword: kws[0], publishedFrom: since.toISOString() }; if (region) c.regions = region;
    const r = await cfSearch(c, 10), today = new Date().toISOString().slice(0, 10);
    const fresh = r.items.filter(n => !n.deadlineDate || String(n.deadlineDate).slice(0, 10) >= today);      // only ones still open
    if (fresh.length) alerts.push({ lvl: 'info', kind: 'contracts', text: fresh.length + ' new public tender' + (fresh.length === 1 ? '' : 's') + ' for "' + kws[0] + '"' + (region ? ' in ' + region : '') + ': ' + fresh.slice(0, 2).map(n => String(n.title || '').slice(0, 70)).join('; ') });
  }
  return { ok: true, alerts, checked: saved.length, at: new Date().toISOString() };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, error: 'Use POST.' }); }
  try {
    if (!(await authed(req))) return res.status(401).json({ ok: false, error: 'Please sign in again.' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const a = body.action;
    if (a === 'funds') return res.status(200).json({ ok: true, funds: seed.match({ area: body.area, what: body.what, size: body.size, type: body.type }), region: seed.regionFor(body.area || ''), foundation: (seed.foundationsFor(body.area || '')[0] || [])[0] || '' });
    if (a === 'peers') return res.status(200).json(await actPeers(body));
    if (a === 'gov') return res.status(200).json(await actGov(body));
    if (a === 'trusts') return res.status(200).json(await actTrusts(body));
    if (a === 'watch') return res.status(200).json(await actWatch(body));
    return res.status(400).json({ ok: false, error: 'Unknown action.' });
  } catch (e) {
    console.error('[funding]', e);
    return res.status(500).json({ ok: false, error: 'Could not read funding data just now.' });
  }
};
module.exports._test = { funderTable, keywordsFor, looksClosed, valueText, safeUrl, actGov, actPeers, actWatch, orgIdFor };
