// /api/org-export.js — a full export of one organisation's records, for Vorlana's super admins only.
// Used by the Export button in super-admin.html. The records go straight from the database to the super admin's browser,
// which builds the files there: nothing is sent to any other service.
// POST { action:'tables', org_id }            → { tables:[{ name, n }], left_out:[...] }
// POST { action:'rows', org_id, table, offset } → { rows:[...], more:bool }   (1,000 at a time)
// Sign-in codes, QR link codes and internal hashes are removed from every row before it leaves the server.
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const PAGE = 1000;
// not the organisation's own records: Vorlana's logs, logins, cached public data and stored access keys
const LEAVE_OUT = { ai_usage: 'Vorlana\'s own log of AI requests (no content)', invitations: 'pending login invitations', memberships: 'which logins belong to the organisation (internal IDs)', donation_links: 'saved connections to giving platforms (access keys)',
  funder_giving: 'cached public grants data', participant_access_log: 'Vorlana\'s access log', duplicate_flags: 'internal clean-up flags' };
const SECRET = /^(token|claim_token|public_token|access_token|refresh_token|secret|api_key|password|row_hash|hash|prev_hash|org_id)$|_token$/i;
const KNOWN = ['bids', 'budget_lines', 'budget_recurring', 'budget_spend', 'caseload_cover', 'checkins', 'circular_activities', 'circular_item_events', 'circular_items', 'company_enquiries', 'company_offers', 'contacts', 'contracts', 'donations', 'employers',
  'events', 'evidence', 'feedback', 'form_maps', 'funders', 'intake_requests', 'key_dates', 'participant_access', 'participants', 'partner_profiles', 'partner_referrals', 'referrals', 'sentinel_actions', 'sentinel_briefings', 'sentinel_decisions',
  'sentinel_outreach', 'social_posts', 'spend_rules', 'survey_measures', 'volunteer_checkins', 'volunteer_hours', 'volunteer_links', 'volunteer_signups', 'volunteer_sites', 'volunteers'];

const H = extra => Object.assign({ apikey: KEY, Authorization: `Bearer ${KEY}`, Accept: 'application/json' }, extra || {});
async function superAdmin(req) {
  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok || !SUPABASE_URL || !KEY) return false;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${tok}` } }).catch(() => null);
  if (!r || !r.ok) return false;
  const u = await r.json().catch(() => null); if (!u || !u.id) return false;
  const s = await fetch(`${SUPABASE_URL}/rest/v1/super_admins?user_id=eq.${encodeURIComponent(u.id)}&select=user_id&limit=1`, { headers: H() }).catch(() => null);
  const rows = s && s.ok ? await s.json().catch(() => []) : [];
  return Array.isArray(rows) && rows.length > 0 ? u : false;
}
// Every table that has an org_id column, read from the database's own description of itself; the known list is the fallback
async function tablesWithOrg() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/`, { headers: H({ Accept: 'application/openapi+json' }) });
    const j = r.ok ? await r.json() : null, defs = (j && j.definitions) || null;
    if (defs) { const out = Object.keys(defs).filter(t => /^[a-z][a-z0-9_]*$/.test(t) && defs[t] && defs[t].properties && defs[t].properties.org_id && !/_view$|^v_/.test(t)); if (out.length) { const order = {}; out.forEach(t => { const p = defs[t].properties; order[t] = p.id ? 'id' : p.created_at ? 'created_at' : ''; }); return { names: out.sort(), found: true, order }; } }
  } catch (e) { /* use the known list */ }
  return { names: KNOWN.slice().sort(), found: false, order: {} };
}
async function countFor(table, orgId) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?org_id=eq.${orgId}&select=org_id&limit=1`, { headers: H({ Prefer: 'count=exact' }) });
    if (!r.ok) return null;
    const m = /\/(\d+)\s*$/.exec(r.headers.get('content-range') || ''); return m ? +m[1] : null;
  } catch (e) { return null; }
}
const clean = row => { const o = {}; Object.keys(row || {}).forEach(k => { if (!SECRET.test(k)) o[k] = row[k]; }); return o; };

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, error: 'Use POST.' }); }
  try {
    const user = await superAdmin(req);
    if (!user) return res.status(403).json({ ok: false, error: 'Only Vorlana\'s own administrators can export an organisation.' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const orgId = String(body.org_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orgId)) return res.status(400).json({ ok: false, error: 'That is not an organisation ID.' });
    const all = await tablesWithOrg();
    if (body.action === 'tables') {
      const names = all.names.filter(t => !LEAVE_OUT[t]);
      const counts = await Promise.all(names.map(t => countFor(t, orgId)));
      const tables = names.map((t, i) => ({ name: t, n: counts[i] })).filter(t => t.n > 0);
      console.log('[org-export] ' + user.email + ' listed ' + orgId + ': ' + tables.length + ' tables');
      return res.status(200).json({ ok: true, tables, left_out: Object.keys(LEAVE_OUT).filter(t => all.names.includes(t)).map(t => ({ name: t, why: LEAVE_OUT[t] })), complete: all.found });
    }
    if (body.action === 'rows') {
      const table = String(body.table || '');
      if (!all.names.includes(table) || LEAVE_OUT[table]) return res.status(400).json({ ok: false, error: 'That table is not part of an export.' });
      const offset = Math.max(0, parseInt(body.offset, 10) || 0);
      // pages must come back in a fixed order, or a row could be read twice and another missed
      const by = all.found ? all.order[table] : 'id', url = o => `${SUPABASE_URL}/rest/v1/${table}?org_id=eq.${orgId}&select=*${o ? '&order=' + o : ''}&limit=${PAGE}&offset=${offset}`;
      let r = await fetch(url(by), { headers: H() });
      if (!r.ok && by && !all.found) r = await fetch(url(''), { headers: H() });      // a table on the known list with no id column
      if (!r.ok) return res.status(502).json({ ok: false, error: 'Could not read ' + table + ' (' + r.status + ').' });
      const rows = (await r.json()) || [];
      return res.status(200).json({ ok: true, rows: rows.map(clean), more: rows.length === PAGE });
    }
    return res.status(400).json({ ok: false, error: 'Unknown action.' });
  } catch (e) {
    console.error('[org-export]', e);
    return res.status(500).json({ ok: false, error: 'The export could not be read just now.' });
  }
};
module.exports._test = { clean, SECRET, LEAVE_OUT };
