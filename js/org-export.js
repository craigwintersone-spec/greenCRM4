// js/org-export.js — the Export button in super-admin.html.
// Fetches one organisation's records from /api/org-export and builds the download in this browser:
// a spreadsheet (CSV) per table, one JSON file for software or AI agents, and a read-me. Nothing is sent to any other service.
(function () {
  'use strict';
  var LABEL = { bids: 'Funding bids', budget_lines: 'Budget lines', budget_recurring: 'Fixed costs', budget_spend: 'Spending', caseload_cover: 'Caseload cover', checkins: 'Check-ins at sessions (answers to your check-in form)',
    circular_activities: 'Your reuse and repair activities (set-up)', circular_item_events: 'History of each item (every step logged)', circular_items: 'Items logged (reuse, repair, food and so on)', company_enquiries: 'Enquiries from companies',
    company_offers: 'What you offer companies', contacts: 'Contacts', contracts: 'Funding agreements', donations: 'Donations', employers: 'Employers', events: 'Sessions and events', evidence: 'Evidence', feedback: 'Feedback responses (one row per response)',
    form_maps: 'Saved funder form set-ups', funders: 'Funders', intake_requests: 'Sign-up requests', key_dates: 'Key dates', participant_access: 'Who can see which people', participants: 'People you support', partner_profiles: 'Referral partners',
    partner_referrals: 'Referrals from partners', referrals: 'Referrals', sentinel_actions: 'Follow-up actions', sentinel_briefings: 'Saved briefings', sentinel_decisions: 'Follow-up decisions', sentinel_outreach: 'Follow-up messages',
    social_posts: 'Saved social media posts', spend_rules: 'Spending rules', survey_measures: 'Your feedback questions', volunteer_checkins: 'Volunteer check-ins and check-outs', volunteer_hours: 'Volunteer hours (one row per session)',
    volunteer_links: 'Volunteers\' own page links', volunteer_signups: 'Volunteer sign-ups to sessions', volunteer_sites: 'Volunteer sign-in sites', volunteers: 'Volunteers' };
  function cell(v) {
    if (v == null) return '';
    var s = typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (typeof v === 'string' && /^[=+@]|^-(?!\d)/.test(s)) s = "'" + s;          // a spreadsheet must never run a cell someone typed into a public form
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCSV(rows) {
    var cols = []; rows.forEach(function (r) { Object.keys(r).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); }); });
    var rank = function (k) { return k === 'id' ? 0 : (k === 'created_at' || k === 'updated_at') ? 2 : 1; };
    cols.sort(function (a, b) { return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0); });
    return '\uFEFF' + [cols.map(cell).join(',')].concat(rows.map(function (r) { return cols.map(function (k) { return cell(r[k]); }).join(','); })).join('\r\n') + '\r\n';
  }
  function readme(org, data, leftOut, complete) {
    var names = Object.keys(data).sort(), dates = [];
    names.forEach(function (t) { data[t].forEach(function (r) { if (r.created_at) dates.push(String(r.created_at).slice(0, 10)); }); });
    dates.sort();
    var day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), up = String(org).toUpperCase();
    var pad = function (s, n) { s = String(s); while (s.length < n) s += ' '; return s; };
    var L = [up + ': DATA EXPORT FROM VORLANA', 'Exported on ' + day + '.' + (dates.length ? ' Records run from ' + dates[0] + ' to ' + dates[dates.length - 1] + '.' : ''), '',
      'This is everything Vorlana holds for ' + org + '. The data is yours.', '', 'WHAT IS IN HERE', ''];
    names.forEach(function (t) { L.push('  ' + pad(t + '.csv', 30) + pad(data[t].length + ' rows', 12) + (LABEL[t] || t)); });
    L = L.concat(['', '  ' + pad('all-records.json', 30) + 'the same records in one file, for software or AI agents to read', '',
      'HOW TO OPEN', '  Each .csv file opens in Excel or Google Sheets. One row is one record.', '  Records link by ID: for example volunteer_hours.volunteer_id matches volunteers.id, and feedback.event_id matches events.id.',
      '  Columns such as "answers" hold several values in one cell, written as JSON.', '', 'WHAT IS LEFT OUT, AND WHY']);
    (leftOut || []).forEach(function (x) { L.push('  ' + x.name + ': ' + x.why); });
    L = L.concat(['  Sign-in and QR link codes are removed from every file, so this export cannot be used to get into your account or forms.', '',
      'PLEASE HANDLE WITH CARE', '  These files can hold personal details of real people: names, contact details and, where people gave it, equality information.',
      '  Store them somewhere secure, share them only with people who need them, and delete copies you no longer need.', '', 'Questions: hello@vorlana.com']);
    if (!complete) L.splice(4, 0, 'NOTE: this export was built from Vorlana\'s standard list of tables. Ask us if you expected something that is not here.');
    return L.join('\r\n') + '\r\n';
  }
  function loadZip() {
    if (window.JSZip) return Promise.resolve();
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = ok; s.onerror = function () { fail(new Error('Could not load the zip tool. Check your connection and try again.')); }; document.head.appendChild(s); });
  }
  function note(t, done) {
    var n = document.getElementById('ox-note');
    if (!n) { n = document.createElement('div'); n.id = 'ox-note'; n.setAttribute('role', 'status'); n.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9999;background:#1d1d1f;color:#fff;padding:11px 18px;border-radius:12px;font-size:13.5px;max-width:92vw;box-shadow:0 6px 24px rgba(0,0,0,.25)'; document.body.appendChild(n); }
    n.textContent = t; n.style.display = t ? 'block' : 'none';
    clearTimeout(note.t); if (done) note.t = setTimeout(function () { n.style.display = 'none'; }, 9000);
  }
  async function call(token, body) {
    var r = await fetch('/api/org-export', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
    var j = await r.json().catch(function () { return null; });
    if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || ('The export failed (' + r.status + ').'));
    return j;
  }
  var busy = false;
  window.exportOrg = async function (orgId, orgName) {
    if (busy) return;
    if (!confirm('Export everything Vorlana holds for ' + orgName + '?\n\nThe file will contain personal details of real people. Save it somewhere secure, and share it with the organisation through a restricted link, not as an email attachment.')) return;
    busy = true;
    try {
      note('Preparing the export for ' + orgName + '…');
      var sess = (await sb.auth.getSession()).data.session, token = sess && sess.access_token;
      if (!token) throw new Error('Please sign in again.');
      await loadZip();
      var list = await call(token, { action: 'tables', org_id: orgId });
      if (!list.tables.length) { note(orgName + ' has no records to export.', true); busy = false; return; }
      var data = {}, total = 0;
      for (var i = 0; i < list.tables.length; i++) {
        var t = list.tables[i].name, rows = [], off = 0, page;
        note('Reading ' + (i + 1) + ' of ' + list.tables.length + ': ' + (LABEL[t] || t) + '…');
        do { page = await call(token, { action: 'rows', org_id: orgId, table: t, offset: off }); rows = rows.concat(page.rows); off += page.rows.length; } while (page.more && page.rows.length);
        if (rows.length) { data[t] = rows; total += rows.length; }
      }
      var zip = new window.JSZip(), day = new Date().toISOString().slice(0, 10);
      Object.keys(data).forEach(function (t) { zip.file(t + '.csv', toCSV(data[t])); });
      zip.file('all-records.json', JSON.stringify({ organisation: orgName, exported_on: day, tables: data }, null, 1));
      zip.file('READ-ME.txt', readme(orgName, data, list.left_out, list.complete));
      var blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      var a = document.createElement('a'), slug = String(orgName).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'organisation';
      a.href = URL.createObjectURL(blob); a.download = slug + '-export-' + day + '.zip'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      note('Done: ' + total.toLocaleString('en-GB') + ' records in ' + Object.keys(data).length + ' files, saved to your downloads.', true);
    } catch (e) { note('Export stopped: ' + ((e && e.message) || e), true); }
    busy = false;
  };
  if (window.__VORLANA_TEST) window.__oxTest = { toCSV: toCSV, readme: readme, cell: cell };
})();
