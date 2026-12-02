// js/extensions/templates.js — templates by charity type (demo account only, with ai-office.js)
//   A template sets four things so Vorlana fits the organisation in front of you:
//     • the pages in the menu        • the words used on screen
//     • the words Vorlana writes in  • what the Dashboard shows
//   Pick one or more at the bottom of the menu ("Template: …"). Nothing is deleted: "Show everything" puts it all back.
//   The "Counts only" template adds a Weekly counts page for organisations that hold no records on individuals.
//   Saved in organisations.settings (templates, counts); no SQL needed. Other organisations are not touched.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var A = function () { return window.vlAO; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var PEOPLE = ['participants', 'pipeline', 'referrals', 'partnerrefs', 'safeguarding', 'myday', 'outcomes', 'evidence'];

  // off: pages hidden · names: menu names · words: [one, many, their one, their many] · ai: how Vorlana should write
  var T = [
    { id: 'employment', name: 'Employment and skills', what: 'You support people into work, training or qualifications.',
      pagesTxt: 'People, pipeline, employers, contracts, reports', wordsTxt: 'participants, sessions, starts and outcomes', countsTxt: 'job starts, qualifications, people supported',
      off: ['circular', 'donations', 'companies'], names: { events: 'Sessions' }, words: [],
      ai: 'an employment and skills charity. Write about participants, starts, job outcomes and contracts.' },
    { id: 'dropin', name: 'Drop-in and community', what: 'People come to your sessions, groups, meals or events.',
      pagesTxt: 'Sessions, feedback, volunteers, reports', wordsTxt: 'visitors, sessions, attendances', countsTxt: 'attendances, sessions run, volunteer hours',
      off: PEOPLE.concat(['employers', 'rag', 'budget', 'companies', 'circular', 'funders']), names: { events: 'Sessions', funding: 'Grants', reports: 'Grant reports' },
      words: [['participant', 'participants', 'visitor', 'visitors'], ['event', 'events', 'session', 'sessions'], ['contract', 'contracts', 'grant', 'grants']],
      ai: 'a drop-in and community charity. It keeps no case records. Say "visitor" not "participant", "session" not "event" and "grant" not "contract". Write about attendances, sessions and volunteer hours.' },
    { id: 'housing', name: 'Homelessness and housing support', what: 'You run outreach, a shelter, or support people to keep a home.',
      pagesTxt: 'People (light), visits, safeguarding, reports', wordsTxt: 'guests, visits, move-ons', countsTxt: 'visits, people helped, tenancies kept',
      off: ['pipeline', 'employers', 'circular', 'companies'], names: { participants: 'Guests', events: 'Visits and sessions', reports: 'Council and funder reports', outcomes: 'Move-ons and outcomes', funding: 'Grants and contracts' },
      words: [['participant', 'participants', 'guest', 'guests'], ['event', 'events', 'session', 'sessions']],
      ai: 'a homelessness and housing support charity. Say "guest" not "participant" and "visit" or "session" not "event". Results are move-ons and tenancies kept. Never name a guest.' },
    { id: 'food', name: 'Food bank and reuse', what: 'You share food, repair things, or pass items on.',
      pagesTxt: 'Stock in and out, volunteers, reports', wordsTxt: 'visitors, parcels, items', countsTxt: 'parcels, kilos saved, households',
      off: PEOPLE.concat(['employers', 'rag', 'budget', 'companies', 'funders']), names: { circular: 'Stock in and out', events: 'Opening sessions', contacts: 'Food and item donors', reports: 'Impact reports', funding: 'Grants' },
      words: [['participant', 'participants', 'visitor', 'visitors'], ['event', 'events', 'session', 'sessions'], ['contract', 'contracts', 'grant', 'grants']],
      ai: 'a food bank and reuse charity. It keeps no case records. Say "visitor" or "household" not "participant", "session" not "event" and "grant" not "contract". Write about parcels, kilos saved from waste and households.' },
    { id: 'youth', name: 'Youth and families', what: 'You work with children, young people or parents.',
      pagesTxt: 'People, sessions, consent, reports', wordsTxt: 'young people, families, sessions', countsTxt: 'sessions attended, progress made',
      off: ['pipeline', 'employers', 'circular', 'companies'], names: { participants: 'Young people', events: 'Sessions', outcomes: 'Progress', evidence: 'Consent and evidence', funding: 'Grants' },
      words: [['participant', 'participants', 'young person', 'young people'], ['event', 'events', 'session', 'sessions'], ['contract', 'contracts', 'grant', 'grants']],
      ai: 'a youth and families charity. Say "young person" and "young people" not "participant", "session" not "event" and "grant" not "contract". Never name a child or young person.' },
    { id: 'volunteers', name: 'Volunteer-led group', what: 'Volunteers do most of the work, and you have little or no staff.',
      pagesTxt: 'Volunteers, activities, reports', wordsTxt: 'volunteers, shifts, activities', countsTxt: 'hours given, activities run',
      off: PEOPLE.concat(['employers', 'rag', 'budget', 'companies', 'circular', 'funders', 'funding', 'demographics']), names: { events: 'Activities', reports: 'Yearly report', bd: 'Grant bids', volunteers: 'Volunteers' },
      words: [['event', 'events', 'activity', 'activities'], ['contract', 'contracts', 'grant', 'grants']],
      ai: 'a small volunteer-led group with little or no paid staff. Say "activity" not "event" and "grant" not "contract". Write about volunteers, hours given and activities run. Keep it short and plain.' },
    { id: 'counts', name: 'We do not keep records on individuals', short: 'Counts only', what: 'You count what happens but hold no names. Another system has those.',
      pagesTxt: 'Counts, reports', wordsTxt: 'your own headings', countsTxt: 'whatever your funders ask for',
      off: PEOPLE.concat(['employers', 'rag', 'budget', 'companies', 'circular', 'funders', 'funding', 'demographics', 'volunteers', 'contacts', 'donations', 'events', 'feedback', 'reports', 'impact', 'social']),
      names: { counts: 'This week’s counts', calendar: 'Funders and deadlines' }, words: [['contract', 'contracts', 'grant', 'grants']],
      ai: 'a charity that keeps counts only and holds no records on individuals. Never name or describe an individual. Use the organisation’s own headings for what it counts.' }
  ];
  var byId = function (id) { return T.filter(function (t) { return t.id === id; })[0]; };
  var ALLP = ['dashboard', 'myday', 'participants', 'pipeline', 'referrals', 'partnerrefs', 'safeguarding', 'volunteers', 'employers', 'contacts', 'events', 'feedback', 'circular', 'counts', 'funding', 'funders', 'budget', 'donations', 'calendar', 'bd', 'companies', 'reports', 'impact', 'outcomes', 'demographics', 'rag', 'evidence', 'social', 'settings'];

  // ── which templates are picked ────────────────────────────────
  var LKEY = function () { return 'vl_tpl_' + (typeof orgId !== 'undefined' && orgId ? orgId : ''); };
  function picked() {
    var st = (typeof currentOrg !== 'undefined' && currentOrg && currentOrg.settings) || {}, ids = null;
    if (Array.isArray(st.templates)) ids = st.templates;
    else { try { ids = JSON.parse(localStorage.getItem(LKEY()) || 'null'); } catch (e) { ids = null; } }
    return (Array.isArray(ids) ? ids : []).map(byId).filter(Boolean);
  }
  // a page is hidden only when every picked template hides it; Weekly counts shows only with the counts template
  function offPages(list) {
    if (!list.length) return ['counts'];
    var off = ALLP.filter(function (p) { return list.every(function (t) { return t.off.indexOf(p) >= 0; }); });
    if (!list.some(function (t) { return t.id === 'counts'; })) off.push('counts');
    return off;
  }
  var hasCounts = function () { return picked().some(function (t) { return t.id === 'counts'; }); };
  var label = function (list) { return list.map(function (t) { return t.short || t.name; }).join(' + '); };

  // ── paint the menu straight away from the last choice, so nothing flashes on refresh ──
  function css(off) {
    var s = $('tpl-css'); if (!s) { s = document.createElement('style'); s.id = 'tpl-css'; document.head.appendChild(s); }
    var t = '#sidebar .nav-btn[data-tpl-hide]{display:none !important}' + off.map(function (p) { return '#sidebar .nav-btn[onclick*="go(\'' + p + '\')"]{display:none !important}'; }).join('');
    if (off.indexOf('events') >= 0) t += '#vt-box{display:none !important}';      // the 30-day trends are about sessions and the people at them
    if (s.textContent !== t) s.textContent = t;
  }
  (function early() {
    var off = ['counts'];
    try { var labsOff = /[?&]labs=off\b/.test(location.search) || (localStorage.getItem('vl_labs') === 'off' && !/[?&]labs=on\b/.test(location.search));
      var c = JSON.parse(localStorage.getItem('vl_tpl_last') || 'null'); if (!labsOff && c && Array.isArray(c.off)) off = c.off; } catch (e) { /* none */ }
    css(off);
  })();

  // ── the words on screen ───────────────────────────────────────
  var rules = [];
  function setRules(list) {
    var seen = {}; rules = [];
    list.forEach(function (t) { t.words.forEach(function (w) { if (seen[w[0]]) return; seen[w[0]] = 1; rules.push({ re: new RegExp('\\b(' + w[1] + '|' + w[0] + ')\\b', 'gi'), many: w[1], one: w[2], lots: w[3] }); }); });
  }
  function swap(str) {
    if (!rules.length || !str || str.length < 5) return str;
    rules.forEach(function (r) {
      str = str.replace(r.re, function (m, g, at, all) {
        var pre = all.charAt(at - 1), post = all.substr(at + m.length, 2);
        if (/[\/._=#@&?-]/.test(pre) || /^[._=@\/-]\w/.test(post)) return m;      // part of a web address, file name or email
        var t = m.toLowerCase() === r.many ? r.lots : r.one;
        if (m.length > 1 && m === m.toUpperCase()) return t.toUpperCase();
        return m[0] === m[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1) : t;
      });
    });
    return str;
  }
  function skip(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) return true;      // the option's words are its value
    return !!el.closest('[data-tpl-skip],script,style,textarea,[contenteditable="true"],#modal-evqr,#page-bd');   // Find funding keeps its own words: a public contract there is not a grant
  }
  function walk(root) {
    if (!rules.length || !root) return;
    if (root.nodeType === 3) { if (!skip(root.parentNode)) { var v = swap(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || skip(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, todo = [];
    while ((n = w.nextNode())) todo.push(n);
    todo.forEach(function (x) { if (skip(x.parentNode)) return; var v = swap(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; });
    var ph = root.matches && root.matches('[placeholder]') ? [root] : []; ph = ph.concat(Array.prototype.slice.call(root.querySelectorAll('[placeholder]')));
    ph.forEach(function (i) { if (i.closest('[data-tpl-skip]')) return; var v = swap(i.getAttribute('placeholder')); if (v !== i.getAttribute('placeholder')) i.setAttribute('placeholder', v); });
  }
  function watch() {
    if (!rules.length) return;
    walk(document.body);
    new MutationObserver(function (recs) {      // runs before the screen paints, so the standard words never flash up
      recs.forEach(function (r) { if (r.type === 'characterData') { if (r.target.isConnected) walk(r.target); } else r.addedNodes.forEach(function (n) { if (n.isConnected) walk(n); }); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // ── the menu ──────────────────────────────────────────────────
  var pageOf = function (b) { var m = /go\('([a-z]+)'\)/.exec(b.getAttribute('onclick') || ''); return m ? m[1] : null; };
  function menu(list) {
    var off = offPages(list), names = {};
    list.slice().reverse().forEach(function (t) { Object.keys(t.names).forEach(function (k) { names[k] = t.names[k]; }); });   // the first one picked wins
    document.querySelectorAll('#sidebar .nav-btn').forEach(function (b) {
      var p = pageOf(b); if (!p) return;
      if (off.indexOf(p) >= 0) b.setAttribute('data-tpl-hide', '1'); else b.removeAttribute('data-tpl-hide');
      var l = b.querySelector('span:not(.icon):not(.ai-dot):not(.nav-count)'); if (l && names[p] && l.textContent !== names[p]) { l.textContent = names[p]; b.title = names[p]; }
    });
    css(off);
    if (!menu.kept) { menu.kept = true; try { localStorage.setItem('vl_tpl_last', JSON.stringify({ org: orgId, off: off })); } catch (e) { /* private mode */ } }
    if (typeof window.vlNavSync === 'function') window.vlNavSync();
  }

  // ── Vorlana writes in their words ─────────────────────────────
  function aiWords(list) {
    if (!list.length || typeof window.callClaude !== 'function' || window.callClaude._tpl) return;
    var orig = window.callClaude, line = '\n\nHOUSE WORDS: this organisation is ' + list.map(function (t) { return t.ai; }).join(' It is also ') + ' Use these words in everything you write, even where the figures you are given use other words.';
    window.callClaude = function (sys) { var a = Array.prototype.slice.call(arguments); if (typeof sys === 'string') a[0] = sys + line; return orig.apply(this, a); };
    window.callClaude._tpl = true;
  }

  // ── the Dashboard ─────────────────────────────────────────────
  var TILE = [[/participant|at-risk|outcomes achieved|young pe|guest|visitor/i, 'participants'], [/delivered|feedback/i, 'events'], [/volunteer/i, 'volunteers'], [/divert|waste|co2|repair|item|food|shared|\bkg\b/i, 'circular']];
  function dash(list) {
    var page = $('page-dashboard'); if (!page || !page.classList.contains('active')) return;
    var card = page.querySelector('.morning-briefing'), off = offPages(list);
    if (card && !$('tpl-bar')) {
      var bar = document.createElement('div'); bar.id = 'tpl-bar'; bar.setAttribute('data-tpl-skip', '1');
      bar.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;font-size:12px;color:var(--txt2)';
      bar.innerHTML = '<span style="font-weight:600;color:#174F4E;background:#E3F1F0;border-radius:20px;padding:4px 10px">Template: ' + esc(label(list)) + '</span>' +
        '<span>Vorlana is showing the pages and words for this kind of organisation.</span><a href="#" onclick="vlTemplates();return false" style="color:inherit;font-weight:600">Change</a>';
      card.insertBefore(bar, card.firstChild);
    }
    var gone = function (p) { return off.indexOf(p) >= 0; };
    page.querySelectorAll('#dash-stats .stat-card').forEach(function (c) {
      var l = (c.querySelector('.stat-lbl') || {}).textContent || '', hit = TILE.filter(function (x) { return x[0].test(l); })[0];
      c.style.display = hit && gone(hit[1]) ? 'none' : '';
    });
    var hideCard = function (id, on) { var el = $(id), c = el && el.closest('.card'); if (c) c.style.display = on ? 'none' : ''; };
    hideCard('dash-risk', gone('participants')); hideCard('dash-fb-hi', gone('feedback')); hideCard('dash-conf-j', gone('feedback') || gone('participants'));
    hideCard('dash-activity', gone('participants') && gone('events'));
    // the written briefing is built from people's records, so it is left out when the template holds none
    var mb = $('mb-body'), tg = $('ao-brief-toggle'), rf = card && card.querySelector('.mb-header .btn-ai');
    if (gone('participants')) { if (mb) mb.style.display = 'none'; if (tg) tg.style.display = 'none'; if (rf) rf.style.display = 'none'; }
    if (hasCounts()) countTiles(page);
  }

  // ── choosing ──────────────────────────────────────────────────
  var pick = {};
  function chooser() {
    var ov = $('tpl-ov'); if (!ov) { ov = document.createElement('div'); ov.id = 'tpl-ov'; ov.className = 'modal-overlay'; ov.setAttribute('data-tpl-skip', '1'); ov.innerHTML = '<div class="modal" style="max-width:980px;width:94vw"><div id="tpl-body"></div></div>'; document.body.appendChild(ov); }
    ov.classList.add('open'); ov.style.display = 'flex';
    var n = T.filter(function (t) { return pick[t.id]; });
    $('tpl-body').innerHTML = '<h2 style="margin:0 0 4px">What kind of work do you do?</h2>' +
      '<div style="font-size:13px;color:var(--txt2);margin-bottom:14px">Pick everything that fits. Vorlana switches on the pages you need and uses your words. Nothing is deleted, and you can change it any time.</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;max-height:60vh;overflow:auto;padding:2px">' + T.map(function (t) {
        var on = !!pick[t.id];
        return '<button type="button" aria-pressed="' + on + '" onclick="vlTplPick(\'' + t.id + '\')" style="display:flex;flex-direction:column;gap:8px;text-align:left;padding:14px;border-radius:14px;cursor:pointer;font:inherit;color:inherit;background:' + (on ? '#F1F8F7' : 'var(--surface)') + ';border:2px solid ' + (on ? '#1F6F6D' : 'var(--border)') + '">' +
          '<span style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><span style="font-size:15px;font-weight:700">' + esc(t.name) + '</span><span aria-hidden="true" style="flex-shrink:0;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff;background:' + (on ? '#1F6F6D' : 'transparent') + ';border:2px solid ' + (on ? '#1F6F6D' : '#8e8e93') + '">' + (on ? '✓' : '') + '</span></span>' +
          '<span style="font-size:13px;line-height:1.45;color:var(--txt2)">' + esc(t.what) + '</span>' +
          '<span style="display:flex;flex-direction:column;gap:4px;padding-top:8px;border-top:1px solid var(--border);font-size:12px;line-height:1.4;color:var(--txt3)"><span><b style="color:var(--txt);font-weight:600">Pages on:</b> ' + esc(t.pagesTxt) + '</span><span><b style="color:var(--txt);font-weight:600">Your words:</b> ' + esc(t.wordsTxt) + '</span><span><b style="color:var(--txt);font-weight:600">You count:</b> ' + esc(t.countsTxt) + '</span></span></button>';
      }).join('') + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px"><div id="tpl-msg" style="font-size:13px;color:var(--txt2)">' + (n.length ? 'Chosen: ' + esc(label(n)) : 'Nothing chosen: every page shows, with the standard words.') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" onclick="vlTplClose()">Cancel</button><button class="btn btn-ghost btn-sm" onclick="vlTplSave(true)">Show everything</button><button class="btn btn-p btn-sm" onclick="vlTplSave()">' + (n.length ? 'Set up Vorlana like this' : 'Save') + '</button></div></div>';
  }
  window.vlTemplates = function () { pick = {}; picked().forEach(function (t) { pick[t.id] = true; }); chooser(); };
  window.vlTplPick = function (id) { pick[id] = !pick[id]; chooser(); };
  window.vlTplClose = function () { var ov = $('tpl-ov'); if (ov) { ov.classList.remove('open'); ov.style.display = 'none'; } };
  async function saveSettings(patch) {
    var st = Object.assign({}, (currentOrg && currentOrg.settings) || {}, patch);
    await sbUpdate('organisations', { settings: st }, orgId);
    currentOrg = Object.assign({}, currentOrg, { settings: st });
  }
  window.vlTplSave = async function (none) {
    var ids = none ? [] : T.filter(function (t) { return pick[t.id]; }).map(function (t) { return t.id; });
    try { localStorage.setItem(LKEY(), JSON.stringify(ids)); localStorage.setItem('vl_tpl_last', JSON.stringify({ org: orgId, off: offPages(ids.map(byId)) })); } catch (e) { /* private mode */ }
    try { await saveSettings({ templates: ids }); } catch (e) { if ($('tpl-msg')) $('tpl-msg').textContent = 'Saved on this browser only (' + (e.message || e) + ').'; }
    location.reload();   // the words on every page are put back and painted again from scratch
  };
  function sideButton(list) {
    if ($('tpl-btn')) return; var host = document.querySelector('#sidebar .sidebar-bottom'); if (!host) return;
    var b = document.createElement('button'); b.id = 'tpl-btn'; b.type = 'button'; b.className = 'btn btn-ghost btn-sm'; b.setAttribute('data-tpl-skip', '1');
    b.style.cssText = 'width:100%;margin-bottom:6px;font-size:11.5px;display:block !important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    b.textContent = 'Template: ' + (list.length ? label(list) : 'none') + ' · change'; b.title = 'Set Vorlana up for a kind of charity: its pages and its words';
    b.onclick = window.vlTemplates; host.insertBefore(b, host.firstChild);
  }

  // ── Weekly counts (the Counts only template) ──────────────────
  var C = null, cMsg = '', cOut = '', cWeek = null, cBusy = false;
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function monday(d, back) { d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * (back || 0)); return iso(d); }
  var mon = function (back) { return monday(new Date(), back); };
  var nice = function (w) { return new Date(w + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  var num = function (v) { v = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(v) ? 0 : v; };
  var fmtN = function (v) { return (Math.round(v * 10) / 10).toLocaleString('en-GB'); };
  function counts() {
    if (C) return C;
    var st = (currentOrg && currentOrg.settings && currentOrg.settings.counts) || null;
    if (st && Array.isArray(st.heads) && st.weeks) { C = { heads: st.heads.slice(), weeks: JSON.parse(JSON.stringify(st.weeks)), sample: !!st.sample }; return C; }
    // sample numbers until they enter their own: twelve weeks, with last week left for them to fill in
    var base = [34, 290, 96, 76]; C = { heads: ['People helped', 'Meals served', 'Nights of shelter', 'Volunteer hours'], weeks: {}, sample: true };
    for (var i = 13; i >= 2; i--) C.weeks[mon(i)] = base.map(function (b, j) { return Math.round(b * (0.88 + ((i * 7 + j * 3) % 10) / 40)); });
    return C;
  }
  function span(from, to) {   // totals for weeks "from" to "to" back, and how many of them were entered
    var c = counts(), tot = c.heads.map(function () { return 0; }), got = 0;
    for (var i = from; i <= to; i++) { var w = c.weeks[mon(i)]; if (!w) continue; got++; c.heads.forEach(function (h, j) { tot[j] += num(w[j]); }); }
    return { tot: tot, got: got, of: to - from + 1 };
  }
  var tileHTML = function (l, v, s) { return '<div class="stat-card"><div class="stat-lbl">' + esc(l) + '</div><div class="stat-val">' + esc(v) + '</div><div style="font-size:11px;color:var(--txt3);margin-top:4px">' + esc(s) + '</div></div>'; };
  function tiles() { var c = counts(), a = span(1, 4), b = span(1, 12); return c.heads.slice(0, 4).map(function (h, j) { return tileHTML(h, fmtN(a.tot[j]), 'last 4 weeks · ' + fmtN(b.tot[j]) + ' in 12 weeks' + (c.sample ? ' · sample' : '')); }).join(''); }
  function countTiles(page) {
    var g = $('tpl-count-tiles'), st = $('dash-stats'); if (!st) return;
    if (!g) { g = document.createElement('div'); g.id = 'tpl-count-tiles'; g.className = 'stats-grid'; g.setAttribute('data-tpl-skip', '1'); st.parentNode.insertBefore(g, st); }
    var h = tiles(); if (g.dataset.h !== h) { g.dataset.h = h; g.innerHTML = h; }
  }
  function countsPage() {
    var main = $('main'); if (!main || $('page-counts')) return; var d = document.createElement('div'); d.className = 'page'; d.id = 'page-counts'; d.setAttribute('data-tpl-skip', '1');
    d.innerHTML = '<div class="page-header"><div><div class="page-title">Weekly counts</div><div class="page-sub">Numbers only. No names, no records on individuals.</div></div></div><div id="tpl-counts"></div>';
    main.appendChild(d);
  }
  function renderCounts() {
    var el = $('tpl-counts'); if (!el) return; var c = counts();
    if (!cWeek) cWeek = c.weeks[mon(1)] ? mon(0) : mon(1);
    var cur = c.weeks[cWeek] || [], weeks = [0, 1, 2, 3, 4, 5].map(function (i) { return mon(i); });
    el.innerHTML = (c.sample ? '<div style="padding:9px 12px;border-radius:10px;background:#FEF6E7;color:#8A5A0B;font-size:13px;margin-bottom:14px">These are sample numbers so you can see how it works. <a href="#" onclick="vlCountsClear();return false" style="color:inherit;font-weight:700">Clear them and start with your own</a></div>' : '') +
      '<div class="stats-grid" style="margin-bottom:14px">' + tiles() + '</div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-title">Enter a week</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">' +
        '<div><label for="cn-week">Week starting</label><select id="cn-week" onchange="vlCountsWeek(this.value)" style="width:auto">' + weeks.map(function (w, i) { return '<option value="' + w + '"' + (w === cWeek ? ' selected' : '') + '>' + nice(w) + (i === 0 ? ' (this week)' : i === 1 ? ' (last week)' : '') + (c.weeks[w] ? '' : ' · not entered') + '</option>'; }).join('') + '</select></div>' +
        c.heads.map(function (h, j) { return '<div style="flex:1;min-width:130px"><label for="cn-v' + j + '">' + esc(h) + '</label><input id="cn-v' + j + '" type="number" min="0" step="any" inputmode="decimal" value="' + (cur[j] != null ? esc(cur[j]) : '') + '"/></div>'; }).join('') +
        '<button class="btn btn-p btn-sm" onclick="vlCountsSave()">Save week</button></div>' +
        '<div id="cn-msg" style="font-size:13px;color:var(--txt2);margin-top:8px">' + esc(cMsg) + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">' +
          '<label class="btn btn-ghost btn-sm" style="cursor:pointer;margin:0">Upload a spreadsheet (CSV)<input type="file" accept=".csv,text/csv" style="display:none" onchange="vlCountsFile(this)"/></label>' +
          '<button class="btn btn-ghost btn-sm" onclick="vlCountsHeads()">Change what you count</button></div>' +
        '<div style="font-size:12px;color:var(--txt3);margin-top:8px">Spreadsheet: one row a week, the date in the first column, then a column for each thing you count. In Excel or Google Sheets, save or download it as CSV first.</div></div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-title">Last 8 weeks</div><div style="overflow:auto"><table style="width:100%;font-size:13px;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:6px 8px">Week starting</th>' + c.heads.map(function (h) { return '<th style="text-align:right;padding:6px 8px">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var w = mon(i), r = c.weeks[w]; return '<tr style="border-top:1px solid var(--border)"><td style="padding:6px 8px">' + nice(w) + '</td>' + (r ? c.heads.map(function (h, j) { return '<td style="text-align:right;padding:6px 8px">' + fmtN(num(r[j])) + '</td>'; }).join('') : '<td colspan="' + c.heads.length + '" style="text-align:right;padding:6px 8px;color:var(--txt3)">' + (i === 0 ? 'this week, not entered yet' : 'not entered') + '</td>') + '</tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-title">Vorlana writes it up</div><div style="font-size:13px;color:var(--txt2);margin-bottom:10px">Written from the numbers above and nothing else. Read it, change what you like, then send it yourself.</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-ai btn-sm" onclick="vlCountsWrite(\'funder\')"' + (cBusy ? ' disabled' : '') + '>✦ Funder report</button><button class="btn btn-ai btn-sm" onclick="vlCountsWrite(\'trustee\')"' + (cBusy ? ' disabled' : '') + '>✦ Trustee update</button>' + (cOut ? '<button class="btn btn-ghost btn-sm" onclick="vlCountsCopy()">Copy</button>' : '') + '</div>' +
        '<div id="cn-out" style="white-space:pre-wrap;font-size:14px;line-height:1.6;margin-top:12px">' + esc(cBusy ? 'Writing…' : cOut) + '</div></div>';
  }
  async function keep() { var c = counts(); await saveSettings({ counts: { heads: c.heads, weeks: c.weeks, sample: c.sample } }); }
  window.vlCountsWeek = function (w) { cWeek = w; cMsg = ''; renderCounts(); };
  window.vlCountsSave = async function () {
    var c = counts(), vals = c.heads.map(function (h, j) { return ($('cn-v' + j) || {}).value; });
    if (vals.every(function (v) { return String(v).trim() === ''; })) { cMsg = 'Type at least one number.'; renderCounts(); return; }
    if (vals.some(function (v) { return String(v).trim() !== '' && (isNaN(parseFloat(v)) || parseFloat(v) < 0); })) { cMsg = 'Numbers only, and nothing below zero.'; renderCounts(); return; }
    c.weeks[cWeek] = vals.map(num);
    try { await keep(); cMsg = 'Saved the week starting ' + nice(cWeek) + '.'; } catch (e) { cMsg = 'Couldn’t save: ' + (e.message || e); }
    renderCounts(); if (typeof window.vlPaintChecks === 'function') window.vlPaintChecks();
  };
  window.vlCountsClear = async function () {
    if (!confirm('Clear the sample numbers and start with your own?')) return;
    var c = counts(); c.weeks = {}; c.sample = false; cOut = ''; cWeek = null;
    try { await keep(); cMsg = 'Cleared. Enter your first week below.'; } catch (e) { cMsg = 'Couldn’t save: ' + (e.message || e); }
    renderCounts();
  };
  window.vlCountsHeads = async function () {
    var c = counts(), v = prompt('What do you count each week? Separate each one with a comma.', c.heads.join(', ')); if (v == null) return;
    var heads = v.split(',').map(function (x) { return x.trim().slice(0, 40); }).filter(Boolean).slice(0, 8);
    if (!heads.length) return;
    // a heading that keeps its name keeps its numbers
    var map = heads.map(function (h) { return c.heads.map(function (x) { return x.toLowerCase(); }).indexOf(h.toLowerCase()); });
    Object.keys(c.weeks).forEach(function (w) { var old = c.weeks[w]; c.weeks[w] = map.map(function (i) { return i >= 0 ? num(old[i]) : 0; }); });
    c.heads = heads;
    try { await keep(); cMsg = 'Saved.'; } catch (e) { cMsg = 'Couldn’t save: ' + (e.message || e); }
    renderCounts();
  };
  function parseCSV(text) {
    if (typeof window.vlParseCSV === 'function') return window.vlParseCSV(text);
    return String(text || '').split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) { return l.split(','); });
  }
  function parseDate(s) {
    if (typeof window.vlParseDate === 'function') return window.vlParseDate(s);
    var m = String(s || '').trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/); if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    var d = new Date(s); return isNaN(d) ? null : iso(d);
  }
  function readCSV(text) {
    var rows = parseCSV(text); if (rows.length < 2) return { error: 'That file has no rows of numbers in it.' };
    var heads = rows[0].slice(1).map(function (h) { return String(h || '').trim().slice(0, 40); }), keepCols = [];
    heads.forEach(function (h, j) { if (h) keepCols.push(j); });
    if (!keepCols.length) return { error: 'The first row needs a heading for each thing you count.' };
    if (keepCols.length > 8) keepCols = keepCols.slice(0, 8);
    var weeks = {}, bad = 0;
    rows.slice(1).forEach(function (r) {
      var d = parseDate(r[0]); if (!d || isNaN(new Date(d + 'T00:00:00'))) { bad++; return; }
      var w = monday(new Date(d + 'T00:00:00')); weeks[w] = weeks[w] || keepCols.map(function () { return 0; });
      keepCols.forEach(function (j, k) { weeks[w][k] += num(r[j + 1]); });
    });
    if (!Object.keys(weeks).length) return { error: 'No dates could be read from the first column. Use dates like 24/11/2026.' };
    return { heads: keepCols.map(function (j) { return heads[j]; }), weeks: weeks, bad: bad };
  }
  window.vlCountsFile = function (input) {
    var f = input.files && input.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = async function () {
      var r = readCSV(rd.result); if (r.error) { cMsg = r.error; renderCounts(); return; }
      var n = Object.keys(r.weeks).length, c = counts();
      if (!confirm('Use this file? It has ' + n + ' week' + (n === 1 ? '' : 's') + ' and counts: ' + r.heads.join(', ') + '.\n\nIt replaces the numbers that are here now.')) { input.value = ''; return; }
      c.heads = r.heads; c.weeks = r.weeks; c.sample = false; cOut = ''; cWeek = null;
      try { await keep(); cMsg = 'Read ' + n + ' week' + (n === 1 ? '' : 's') + ' from ' + f.name + (r.bad ? '. ' + r.bad + ' row' + (r.bad === 1 ? '' : 's') + ' had no date and ' + (r.bad === 1 ? 'was' : 'were') + ' left out' : '') + '.'; } catch (e) { cMsg = 'Couldn’t save: ' + (e.message || e); }
      renderCounts(); if (typeof window.vlPaintChecks === 'function') window.vlPaintChecks();
    };
    rd.readAsText(f);
  };
  function facts() {
    var c = counts(), a = span(1, 4), b = span(5, 8), y = span(1, 12), lines = [];
    c.heads.forEach(function (h, j) {
      var ch = b.got && b.tot[j] ? Math.round((a.tot[j] - b.tot[j]) / b.tot[j] * 100) : null, top = 0;
      for (var i = 1; i <= 12; i++) { var w = c.weeks[mon(i)]; if (w) top = Math.max(top, num(w[j])); }
      lines.push(h + ': ' + fmtN(a.tot[j]) + ' in the last 4 weeks' + (b.got ? '; ' + fmtN(b.tot[j]) + ' in the 4 weeks before' + (ch != null ? ' (' + (ch >= 0 ? 'up ' : 'down ') + Math.abs(ch) + '%)' : '') : '') + '; ' + fmtN(y.tot[j]) + ' over the last 12 weeks' + (y.got ? '; weekly average ' + fmtN(y.tot[j] / y.got) + '; busiest week ' + fmtN(top) : ''));
    });
    lines.push('Weeks with numbers entered: ' + y.got + ' of the last 12.');
    if (c.sample) lines.push('These are SAMPLE numbers, not real ones. Say so in one line at the top.');
    return lines.join('\n');
  }
  window.vlCountsWrite = async function (kind) {
    if (cBusy) return; var c = counts();
    if (!span(1, 12).got) { cMsg = 'Enter at least one week first.'; renderCounts(); return; }
    cBusy = true; cOut = ''; renderCounts();
    var name = (currentOrg && currentOrg.name) || 'the organisation';
    var sys = 'You write for ' + name + ', a UK charity that keeps weekly counts only and holds no records on individuals. Write ' + (kind === 'funder' ? 'a progress report to a funder' : 'a short update for the trustees') +
      ' in plain English, ' + (kind === 'funder' ? '250 to 350' : '150 to 220') + ' words. Use ONLY the figures given and the organisation’s own headings. Never invent a number, a name, a story or a quote. No individual is ever described. Where numbers are missing, say so plainly. Plain text, short paragraphs, no markdown.';
    try { cOut = String(await window.callClaude(sys, 'THE COUNTS\n' + facts(), 900, false, { purpose: 'counts_report' }) || '').trim() || 'Nothing came back. Try again.'; }
    catch (e) { cOut = 'Couldn’t write it just now: ' + (e.message || e); }
    cBusy = false; renderCounts();
  };
  window.vlCountsCopy = function () { try { navigator.clipboard.writeText(cOut); cMsg = 'Copied.'; } catch (e) { cMsg = 'Select the text and copy it.'; } renderCounts(); };
  function countChecks() {
    if (!hasCounts()) return [];
    var c = counts(), out = [];
    if (!c.weeks[mon(1)]) out.push({ lvl: 'red', page: 'counts', text: 'Last week’s counts have not been entered yet. It takes 2 minutes.' });
    var a = span(1, 4), b = span(5, 8);
    if (a.got === 4 && b.got === 4) c.heads.forEach(function (h, j) { if (b.tot[j] > 0) { var ch = Math.round((a.tot[j] - b.tot[j]) / b.tot[j] * 100); if (Math.abs(ch) >= 15) out.push({ lvl: 'amber', page: 'counts', text: h + ' ' + (ch > 0 ? 'up ' : 'down ') + Math.abs(ch) + '% on the 4 weeks before (' + fmtN(a.tot[j]) + ' against ' + fmtN(b.tot[j]) + ')' }); } });
    return out;
  }

  // ── start ─────────────────────────────────────────────────────
  var tries = 0, started = false;
  (function wait() {
    if (typeof currentOrg !== 'undefined' && currentOrg && !(currentOrg.settings && currentOrg.settings.demo_account === true)) { css(['counts']); try { localStorage.removeItem('vl_tpl_last'); } catch (e) { /* none */ } return; }   // not the demo account: nothing here applies
    if (window.vlAO && window.vlAO.on() && $('ao-ask-btn') && $('vl-nav') && $('mn-go')) {
      if (started) return; started = true;
      if (typeof isAdviserRole === 'function' && isAdviserRole()) { css(['counts']); return; }
      var list = picked();
      countsPage(); window.VL_EXTRA_PAGES = window.VL_EXTRA_PAGES || {}; window.VL_EXTRA_PAGES.counts = renderCounts;
      menu(list); sideButton(list);
      var prevChecks = window.vlExtraChecks; window.vlExtraChecks = function () { var o = []; try { o = (typeof prevChecks === 'function' ? prevChecks() : []) || []; } catch (e) { o = []; } return o.concat(countChecks()); };
      if (list.length) {
        var off = offPages(list);
        window.vlChecksFilter = function (c) { return c.filter(function (x) { return !x.page || off.indexOf(x.page) < 0; }); };
        if (off.indexOf('donations') >= 0 && typeof window.vlInboxHTML === 'function') window.vlInboxHTML = function () { return ''; };   // the waiting-for-you list is about donations and comms, which this template has switched off
        setRules(list); aiWords(list); watch();
        setInterval(function () { dash(list); menu(list); }, 1200); dash(list);
        if (typeof window.vlPaintChecks === 'function') window.vlPaintChecks();
      }
      return;
    }
    if (typeof currentOrg !== 'undefined' && currentOrg && window.vlAO && !window.vlAO.on() && ++tries > 6) { css(['counts']); return; }   // new features switched off on this browser
    if (++tries > 140) return; setTimeout(wait, 500);
  })();
  if (window.__VORLANA_TEST) window.__tplTest = { T: T, offPages: offPages, swap: swap, setRules: setRules, readCSV: readCSV, monday: monday, counts: counts, countChecks: countChecks, facts: facts };
})();
