// js/extensions/funding-plus.js — Find funding, widened (demo account only, with ai-office.js and /api/funding)
//   Every search now also draws on:
//     • Vorlana's own funder list: Lottery distributors, well-known trusts, company schemes, landfill funds, match funding
//       and the community foundation for your area
//     • funders of charities like you (360Giving open grants data): name up to five similar charities
//     • open public contracts in your region (Contracts Finder)
//     • a local search: council, parish, police, NHS and local trust pots
//   "More ways in" on the Find funding page adds: local businesses to approach, who won public contracts nearby,
//   grant-making trusts to write to, and money you may already be owed.
//   A daily watch tells today's checks when a saved fund looks closed or new contracts appear.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var A = function () { return window.vlAO; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var gbp = function (n) { return '£' + Math.round(+n || 0).toLocaleString('en-GB'); };
  var st = function () { return (typeof currentOrg !== 'undefined' && currentOrg && currentOrg.settings) || {}; };
  var setup = function () { try { return typeof bdSetupRead === 'function' && $('bd-area') && $('bd-area').value ? bdSetupRead() : (typeof bdSetupGet === 'function' ? bdSetupGet() : {}); } catch (e) { return {}; } };
  var post = function (body) { return _postJSON('/api/funding', body); };
  var LS = function (k) { return 'vl_fp_' + k + '_' + orgId; };
  var load = function (k) { try { return JSON.parse(localStorage.getItem(LS(k)) || 'null'); } catch (e) { return null; } };
  var keep = function (k, v) { try { localStorage.setItem(LS(k), JSON.stringify(v)); } catch (e) { /* private mode */ } };
  async function saveSettings(patch) {
    var s = Object.assign({}, st(), patch);
    await sbUpdate('organisations', { settings: s }, orgId);
    currentOrg = Object.assign({}, currentOrg, { settings: s });
  }
  var peers = function () { return Array.isArray(st().bd_peers) ? st().bd_peers : (load('peers') || []); };

  // ── 1. More in every search ───────────────────────────────────
  window.vlBdExtraLanes = function (c) {
    if (!A() || !A().on()) return [];
    return [['Local funders and public pots', 'You are a UK local funding researcher. Search ONLY for money that is local to ' + c.area + ': the community foundation covering it, the council\'s community, ward or councillor grants, town and parish council grants, the Police and Crime Commissioner\'s community fund, NHS integrated care board and public health grants, small grants run by the local voluntary sector council (CVS), housing association community funds, and local charitable trusts that only give in ' + c.area + '. They should suit ' + c.what + '. Do not return national funders.']];
  };
  var lastGov = null;
  window.vlBdExtraItems = async function (c) {
    if (!A() || !A().on()) return [];
    var groups = [], names = peers();
    var jobs = [
      post({ action: 'funds', area: c.area, what: c.whatKeys, size: c.size, type: c.type }).then(function (r) {
        var by = {};
        ((r && r.funds) || []).forEach(function (f) {
          var lane = /company|landfill|match/.test(f.kind) ? 'Corporate and environmental funders' : 'Trusts, foundations and the Lottery';
          (by[lane] = by[lane] || []).push({ funder: f.funder, programme: f.programme, deadline: f.deadline, value: f.value, eligibility: f.eligibility, fit: f.fit, url: f.url, score: f.score, catch: f.catch || '', seed: true, kind: f.kind, ask: !!f.ask, skipCheck: !!f.ask });
        });
        Object.keys(by).forEach(function (l) { groups.push({ lane: l, items: by[l] }); });
      }).catch(function () { /* the live searches still stand */ }),
      post({ action: 'gov', area: c.area, what: c.whatKeys }).then(function (r) {
        lastGov = r && r.ok ? r : null; if (lastGov) { S.won = lastGov; if (!lastGov.limited && !lastGov.failed) keep('gov', lastGov); }
        groups.push({ lane: 'Public contracts', items: ((r && r.open) || []).map(function (n) {
          return { funder: n.buyer, programme: n.title, deadline: n.deadline, value: n.value, url: n.url, score: 3, skipCheck: true, checked: 'Open on Contracts Finder today', kind: 'contract',
            fit: 'An open public contract' + (n.vcse ? ', marked as suitable for voluntary organisations' : '') + (n.about ? ': ' + n.about.slice(0, 150) : '.'), catch: 'a contract, not a grant: you tender for it' };
        }) });
      }).catch(function () { /* optional */ })
    ];
    if (names.length) jobs.push(post({ action: 'peers', names: names }).then(function (r) {
      if (r && r.ok) keep('peersResult', r);
      var n = ((r && r.peers) || []).filter(function (p) { return p.found; }).length;
      groups.push({ lane: 'Funders of groups like you', items: ((r && r.funders) || []).slice(0, 8).map(function (f) {
        return { funder: f.name, programme: '', deadline: '', value: f.typical ? 'typical grant ' + gbp(f.typical) : '', url: '', score: f.peers >= 2 ? 5 : 4, evidence: true,
          fit: 'Funded ' + f.peers + ' of the ' + n + ' charit' + (n === 1 ? 'y' : 'ies') + ' you named: ' + f.examples.slice(0, 2).map(function (e) { return e.recipient + (e.amount ? ' (' + gbp(e.amount) + (e.date ? ', ' + e.date.slice(0, 4) : '') + ')' : ''); }).join('; ') + '.',
          giving: { found: true, typical: f.typical ? { median: f.typical } : null, lastAward: f.last, source: f.source, localExamples: [] } };
      }) });
    }).catch(function () { /* optional */ }));
    await Promise.all(jobs);
    paint();
    return groups;
  };

  // ── 2. More ways in ───────────────────────────────────────────
  var S = { open: {}, biz: null, bizBusy: false, bizErr: '', won: null, wonBusy: false, trusts: null, trustsBusy: false, peersBusy: false, peersMsg: '', draft: {}, draftBusy: '' };
  var OWED = [
    ['rates', 'Charitable rate relief', 'Registered charities get up to 80% off business rates on premises used mainly for charitable purposes. Your council can top that up so you pay nothing.', 'Ask your council\'s business rates team.', 'https://www.gov.uk/apply-for-business-rate-relief/charitable-rate-relief'],
    ['giftaid', 'Gift Aid', 'An extra 25p for every £1 given by a UK taxpayer who has made a Gift Aid declaration.', 'Register with HMRC, then claim online.', 'https://www.gov.uk/claim-gift-aid'],
    ['gasds', 'Small donations top-up (GASDS)', 'A 25% top-up on cash and contactless donations of £30 or less, with no declaration needed, up to £2,000 a year. You must also claim Gift Aid in the same tax year.', 'Claimed with your Gift Aid claim.', 'https://www.gov.uk/claim-gift-aid/small-donations-scheme'],
    ['ea', 'Employment Allowance', 'Up to £10,500 a year off your employer National Insurance bill. Charities with paid staff can claim.', 'Claimed through your payroll software.', 'https://www.gov.uk/claim-employment-allowance'],
    ['vat', 'VAT reliefs for charities', 'Charities pay no VAT, or a reduced rate, on some things they buy, such as advertising and some fuel and power.', 'Give the supplier a declaration that you are a charity.', 'https://www.gov.uk/vat-charities'],
    ['tools', 'Free advertising and software', 'Google gives eligible charities free search advertising, and Google, Microsoft and Canva offer charities free or discounted software.', 'Apply once; it is checked against your charity number.', 'https://www.google.com/nonprofits/'],
    ['goods', 'Donated goods', 'In Kind Direct and Neighbourly pass new goods and surplus from companies on to charities.', 'Sign up as a charity member.', 'https://www.inkinddirect.org/']
  ];
  var owed = function () { return st().owed || load('owed') || {}; };
  function owedLeft() { var o = owed(); return OWED.filter(function (x) { return o[x[0]] === 'no'; }).length; }
  function owedUnanswered() { var o = owed(); return OWED.filter(function (x) { return !o[x[0]]; }).length; }
  function gasdsGuess() {
    try { var from = A().iso(A().addDays(new Date(), -365)), sum = 0; A().S.don.forEach(function (d) { if (/cash/i.test(d.method || '') && !d.gift_aid && +d.amount > 0 && +d.amount <= 30 && String(d.gift_date || '') >= from) sum += +d.amount; });
      return sum ? Math.min(2000, Math.round(sum * 0.25)) : 0; } catch (e) { return 0; }
  }
  var row = function (k, title, sub, body) {
    var on = !!S.open[k];
    return '<div style="border-top:1px solid var(--border)"><button type="button" onclick="vlFpToggle(\'' + k + '\')" aria-expanded="' + on + '" style="display:flex;width:100%;gap:10px;align-items:center;justify-content:space-between;padding:12px 0;background:none;border:0;cursor:pointer;text-align:left;font:inherit;color:inherit">' +
      '<span><b style="font-size:14px">' + esc(title) + '</b><span style="display:block;font-size:12.5px;color:var(--txt2);margin-top:2px">' + sub + '</span></span><span aria-hidden="true" style="color:var(--txt3);font-size:13px">' + (on ? '▾' : '▸') + '</span></button>' +
      (on ? '<div style="padding:0 0 14px">' + body + '</div>' : '') + '</div>';
  };
  var credit = function (t) { return '<div style="font-size:11px;color:var(--txt3);margin-top:8px">' + t + '</div>'; };
  var draftBox = function (k) { return S.draft[k] ? '<div style="white-space:pre-wrap;font-size:13px;line-height:1.55;background:var(--surface2,#F5F5F7);border-radius:10px;padding:10px 12px;margin:6px 0 10px">' + esc(S.draft[k]) + '<div style="margin-top:8px"><button class="btn btn-ghost btn-sm" type="button" onclick="vlFpCopy(\'' + k + '\')">Copy</button></div></div>' : ''; };
  var draftBtn = function (k, label) { return '<button class="btn btn-ghost btn-sm" type="button" onclick="vlFpDraft(\'' + k + '\')"' + (S.draftBusy ? ' disabled' : '') + '>' + (S.draftBusy === k ? 'Writing…' : (label || 'Draft the approach')) + '</button>'; };

  function peersBody() {
    var r = load('peersResult'), names = peers();
    return '<div style="font-size:13px;color:var(--txt2);margin-bottom:8px">Name up to five charities that do similar work to you, ideally near you. Vorlana looks up who has funded them and adds those funders to every search.</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><input id="fp-peers" value="' + esc(names.join(', ')) + '" placeholder="e.g. Riverside Youth Project, Little Miracles, 1175019" style="flex:1;min-width:220px;font-size:13px"/><button class="btn btn-p btn-sm" type="button" onclick="vlFpPeers()"' + (S.peersBusy ? ' disabled' : '') + '>' + (S.peersBusy ? 'Looking…' : 'Find their funders') + '</button></div>' +
      '<div style="font-size:12px;color:var(--txt3);margin-top:6px">A charity number works best. Separate each with a comma.</div>' +
      (S.peersMsg ? '<div style="font-size:13px;color:var(--txt2);margin-top:8px">' + esc(S.peersMsg) + '</div>' : '') +
      (r && r.peers && r.peers.length ? '<div style="font-size:12.5px;color:var(--txt2);margin-top:10px">' + r.peers.map(function (p) { return esc(p.name) + ': ' + (p.found ? p.grants + ' grant' + (p.grants === 1 ? '' : 's') + ' on record' : 'not found in the open data'); }).join(' · ') + '</div>' : '') +
      (r && r.funders && r.funders.length ? '<div style="margin-top:10px">' + r.funders.slice(0, 12).map(function (f) {
        return '<div style="padding:8px 0;border-top:1px solid var(--border);font-size:13px"><b>' + esc(f.name) + '</b> <span style="color:var(--txt2)">funded ' + f.peers + ' of them · ' + f.grants + ' grant' + (f.grants === 1 ? '' : 's') + (f.typical ? ' · typical ' + gbp(f.typical) : '') + (f.last ? ' · last ' + esc(f.last) : '') + '</span>' +
          '<div style="font-size:12.5px;color:var(--txt2);margin-top:2px">' + f.examples.slice(0, 2).map(function (e) { return esc(e.recipient) + (e.amount ? ' ' + gbp(e.amount) : '') + (e.title ? ' for “' + esc(e.title.slice(0, 70)) + '”' : ''); }).join('; ') + ' <a href="' + esc(f.source) + '" target="_blank" rel="noopener" style="color:inherit">see on GrantNav</a></div></div>';
      }).join('') + credit('Grant data from 360Giving and the funders who publish it (CC BY 4.0). It only covers funders that publish their grants openly.') + '</div>'
        : r && r.peers ? '<div style="font-size:13px;color:var(--txt3);margin-top:8px">No funders on record for those names. Try their charity numbers.</div>' : '');
  }
  function bizBody() {
    return '<div style="font-size:13px;color:var(--txt2);margin-bottom:8px">Larger employers near you that give to local causes: a charity of the year, volunteering days, matched giving or a community fund. These are asks, not application forms.</div>' +
      '<button class="btn btn-ai btn-sm" type="button" onclick="vlFpBiz()"' + (S.bizBusy ? ' disabled' : '') + '>' + (S.bizBusy ? 'Searching…' : (S.biz ? '↻ Search again' : '✦ Find local businesses')) + '</button>' +
      (S.bizErr ? '<div style="font-size:13px;color:var(--txt2);margin-top:8px">' + esc(S.bizErr) + '</div>' : '') +
      (S.biz && S.biz.length ? '<div style="margin-top:10px">' + S.biz.map(function (b, i) {
        return '<div style="padding:9px 0;border-top:1px solid var(--border);font-size:13px"><b>' + esc(b.name) + '</b>' + (b.what ? ' <span style="color:var(--txt2)">' + esc(b.what) + '</span>' : '') +
          (b.giving ? '<div style="color:var(--txt2);margin-top:2px">How they give: ' + esc(b.giving) + '</div>' : '') + (b.why ? '<div style="color:var(--txt2);margin-top:2px">Why ask them: ' + esc(b.why) + '</div>' : '') +
          '<div style="display:flex;gap:6px;align-items:center;margin-top:6px">' + draftBtn('biz' + i) + (/^https?:\/\//.test(b.url || '') ? '<a href="' + esc(b.url) + '" target="_blank" rel="noopener" style="font-size:12.5px;color:inherit">Their page ↗</a>' : '') + '</div>' + draftBox('biz' + i) + '</div>';
      }).join('') + credit('Found by a live web search. Check each one before you write to them.') + '</div>' : '');
  }
  function wonBody() {
    var g = S.won;
    return '<div style="font-size:13px;color:var(--txt2);margin-bottom:8px">Organisations that won larger public contracts in your region in the last year. Many have to show local community benefit, or need local delivery partners, so they are worth an approach.</div>' +
      '<button class="btn btn-ghost btn-sm" type="button" onclick="vlFpWon()"' + (S.wonBusy ? ' disabled' : '') + '>' + (S.wonBusy ? 'Looking…' : (g ? '↻ Look again' : 'Look on Contracts Finder')) + '</button>' +
      (g && g.note ? '<div style="font-size:13px;color:var(--txt2);margin-top:8px">' + esc(g.note) + '</div>' : '') +
      (g && (g.limited || g.failed) ? '<div style="font-size:13px;color:var(--txt2);margin-top:8px">Contracts Finder didn’t answer just now. Try again in a few minutes.</div>' : '') +
      (g && g.won && g.won.length ? '<div style="margin-top:10px">' + g.won.map(function (w, i) {
        return '<div style="padding:9px 0;border-top:1px solid var(--border);font-size:13px"><b>' + esc(w.supplier) + '</b> <span style="color:var(--txt2)">won ' + (w.value ? gbp(w.value) + ' ' : '') + 'from ' + esc(w.buyer) + (w.date ? ' · ' + esc(w.date) : '') + '</span><div style="color:var(--txt2);margin-top:2px">' + esc(String(w.title).slice(0, 120)) + ' <a href="' + esc(w.url) + '" target="_blank" rel="noopener" style="color:inherit">notice ↗</a></div>' +
          '<div style="margin-top:6px">' + draftBtn('won' + i) + '</div>' + draftBox('won' + i) + '</div>';
      }).join('') + credit('Contains public sector information from Contracts Finder, licensed under the Open Government Licence v3.0.') + '</div>'
        : g && !g.note && !g.limited && !g.failed ? '<div style="font-size:13px;color:var(--txt3);margin-top:8px">Nothing over £250,000 awarded in ' + esc(g.region || 'your region') + ' for “' + esc((g.keywords || [])[0] || '') + '” in the last year.</div>' : '');
  }
  function trustsBody() {
    var t = S.trusts;
    return '<div style="font-size:13px;color:var(--txt2);margin-bottom:8px">Charities on the register that make grants to organisations in your area. Many have no website and no form: you write them a short letter.</div>' +
      '<button class="btn btn-ghost btn-sm" type="button" onclick="vlFpTrusts()"' + (S.trustsBusy ? ' disabled' : '') + '>' + (S.trustsBusy ? 'Looking…' : (t ? '↻ Look again' : 'Show trusts for my area')) + '</button>' +
      (t && t.notLoaded ? '<div style="font-size:13px;color:var(--txt2);margin-top:8px">The register of grant-making charities has not been loaded into Vorlana yet.</div>' : '') +
      (t && t.note ? '<div style="font-size:13px;color:var(--txt2);margin-top:8px">' + esc(t.note) + '</div>' : '') +
      (t && t.trusts && t.trusts.length ? '<div style="margin-top:10px">' + t.trusts.map(function (x, i) {
        return '<div style="padding:9px 0;border-top:1px solid var(--border);font-size:13px"><b>' + esc(x.name) + '</b> <span style="color:var(--txt2)">spends about ' + gbp(x.spending) + ' a year · ' + esc(String(x.areas || '').slice(0, 80)) + '</span>' +
          '<div style="display:flex;gap:8px;align-items:center;margin-top:6px">' + draftBtn('tr' + i, 'Draft a letter') + '<a href="https://register-of-charities.charitycommission.gov.uk/charity-search/-/charity-details/' + encodeURIComponent(x.charity_number) + '" target="_blank" rel="noopener" style="font-size:12.5px;color:inherit">Register entry ↗</a>' + (/^https?:\/\//.test(x.website || '') ? '<a href="' + esc(x.website) + '" target="_blank" rel="noopener" style="font-size:12.5px;color:inherit">Website ↗</a>' : '') + '</div>' + draftBox('tr' + i) + '</div>';
      }).join('') + credit('From the Charity Commission register of charities. Check each trust’s own entry for what it funds before you write.') + '</div>'
        : t && !t.notLoaded && !t.note ? '<div style="font-size:13px;color:var(--txt3);margin-top:8px">No grant-making trusts found for that area.</div>' : '');
  }
  function owedBody() {
    var o = owed(), g = gasdsGuess();
    return '<div style="font-size:13px;color:var(--txt2);margin-bottom:8px">Reliefs and schemes many small charities miss. No bid needed. Tick where you stand on each.</div>' +
      OWED.map(function (x) {
        var v = o[x[0]] || '';
        var opt = function (val, label) { return '<label style="display:inline-flex;gap:5px;align-items:center;font-weight:400;font-size:12.5px;margin:0;cursor:pointer"><input type="radio" name="fp-ow-' + x[0] + '" style="width:auto" ' + (v === val ? 'checked' : '') + ' onchange="vlFpOwed(\'' + x[0] + '\',\'' + val + '\')"/>' + label + '</label>'; };
        return '<div style="padding:10px 0;border-top:1px solid var(--border)"><div style="font-size:13.5px;font-weight:600">' + esc(x[1]) + '</div><div style="font-size:13px;color:var(--txt2);margin-top:2px;line-height:1.5">' + esc(x[2]) + ' ' + esc(x[3]) + ' <a href="' + x[4] + '" target="_blank" rel="noopener" style="color:inherit">Official page ↗</a></div>' +
          (x[0] === 'gasds' && g ? '<div style="font-size:12.5px;color:#174F4E;margin-top:4px">From your donation records: about ' + gbp(g) + ' a year in small cash gifts could be topped up.</div>' : '') +
          '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:6px">' + opt('yes', 'We claim this') + opt('no', 'Not yet') + opt('na', 'Doesn’t apply') + '</div></div>';
      }).join('') + credit('Each has conditions. Check the official page, or ask whoever does your accounts, before you rely on it.');
  }
  function paint() {
    var host = $('bd-v-opps'), after = $('bd-s1'); if (!host || !after) return;
    var p = $('fp-panel'); if (!p) { p = document.createElement('div'); p.id = 'fp-panel'; p.className = 'card'; p.style.cssText = 'margin-top:14px;padding-bottom:4px'; after.parentNode.insertBefore(p, after.nextSibling); }
    var names = peers(), r = load('peersResult'), left = owedLeft(), un = owedUnanswered();
    var h = '<div class="card-title" style="margin-bottom:2px">More ways in</div><div style="font-size:13px;color:var(--txt2);margin-bottom:10px">Every search now also checks Vorlana’s own funder list, your community foundation, local public pots and open public contracts.</div>' +
      row('peers', 'Who funds charities like you', names.length ? esc(names.length + ' named' + (r && r.funders ? ' · ' + r.funders.length + ' funders found, added to every search' : '')) : 'Name similar charities and see who has funded them', peersBody()) +
      row('biz', 'Local businesses to approach', S.biz ? S.biz.length + ' found' : 'Employers near you that give to local causes', bizBody()) +
      row('won', 'Who won public contracts near you', S.won && S.won.won && S.won.won.length ? S.won.won.length + ' found' : 'Possible partners who need local community benefit', wonBody()) +
      row('trusts', 'Trusts to write to', S.trusts && S.trusts.trusts ? S.trusts.trusts.length + ' found' : 'Grant-making charities in your area, including those with no website', trustsBody()) +
      row('owed', 'Money you may already be owed', un === OWED.length ? 'A five-minute check of reliefs and schemes' : left ? left + ' to look into' : un ? un + ' left to answer' : 'All answered', owedBody());
    if (p.dataset.h !== h) { var f = document.activeElement && document.activeElement.id === 'fp-peers' ? document.activeElement.value : null; p.dataset.h = h; p.innerHTML = h; if (f != null && $('fp-peers')) { $('fp-peers').value = f; $('fp-peers').focus(); } }
  }
  window.vlFpToggle = function (k) { S.open[k] = !S.open[k]; paint(); };

  window.vlFpPeers = async function () {
    var names = String(($('fp-peers') || {}).value || '').split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 5);
    S.peersBusy = true; S.peersMsg = ''; paint();
    try { keep('peers', names); await saveSettings({ bd_peers: names }); } catch (e) { /* kept on this browser */ }
    if (!names.length) { keep('peersResult', null); S.peersBusy = false; S.peersMsg = 'Cleared.'; paint(); return; }
    try { var r = await post({ action: 'peers', names: names }); if (r && r.ok) keep('peersResult', r); else S.peersMsg = (r && r.error) || 'Couldn’t look that up just now.'; }
    catch (e) { S.peersMsg = 'Couldn’t look that up just now: ' + (e.message || e); }
    S.peersBusy = false; paint();
  };
  function parseList(t) {
    var txt = String(t || '').replace(/<\/?cite[^>]*>/gi, '').replace(/```json|```/gi, ''), end = txt.lastIndexOf(']');
    for (var i = txt.indexOf('['), n = 0; i >= 0 && i < end && n < 30; i = txt.indexOf('[', i + 1), n++) { try { var v = JSON.parse(txt.slice(i, end + 1)); if (Array.isArray(v)) return v; } catch (e) { /* next */ } }
    return null;
  }
  window.vlFpBiz = async function () {
    var s = setup(); if (!s.area) { S.bizErr = 'Add where you deliver in your details first.'; paint(); return; }
    S.bizBusy = true; S.bizErr = ''; paint();
    var what = (typeof bdWhat === 'function' ? bdWhat().join(', ') : '') || 'community work';
    try {
      var out = await callClaude('You research UK companies for a small charity\'s fundraiser. Never ask questions: search and answer. Find up to 8 larger employers or businesses based in or with a major site in ' + s.area + ' that give to local causes: a charity of the year, staff volunteering days, matched giving, a community fund or sponsorship. Prefer firms with a real local presence over national head offices. Never invent a company or a scheme: leave a field "" if you cannot find it. ' +
        'Reply with ONLY a JSON array, no other words: [{"name":"","what":"what the company does, a few words","giving":"how it gives locally, one sentence","why":"why it suits this charity, one sentence","url":"the page about its community giving"}]',
        'The charity works in ' + s.area + ' on ' + what + '.', 1200, true, { model: (typeof AI_MODELS !== 'undefined' ? AI_MODELS.research : undefined), effort: 'medium', purpose: 'bd_search' });
      var list = parseList(out);
      S.biz = (list || []).filter(function (b) { return b && b.name; }).slice(0, 8); keep('biz', S.biz);
      if (!S.biz.length) S.bizErr = 'Nothing came back this time. Try again.';
    } catch (e) { S.bizErr = e && e.message === 'AI_PLAN_GATE' ? '' : 'Couldn’t search just now: ' + ((e && e.message) || e); }
    S.bizBusy = false; paint();
  };
  window.vlFpWon = async function () {
    var s = setup(); S.wonBusy = true; paint();
    try { S.won = await post({ action: 'gov', area: s.area, what: s.what }); if (S.won && S.won.ok && !S.won.limited && !S.won.failed) keep('gov', S.won); } catch (e) { S.won = { failed: true }; }
    S.wonBusy = false; paint();
  };
  window.vlFpTrusts = async function () {
    var s = setup(); S.trustsBusy = true; paint();
    try { S.trusts = await post({ action: 'trusts', area: s.area }); } catch (e) { S.trusts = { note: 'Couldn’t look that up just now.' }; }
    S.trustsBusy = false; paint();
  };
  window.vlFpOwed = async function (k, v) {
    var o = Object.assign({}, owed()); o[k] = v; keep('owed', o);
    try { await saveSettings({ owed: o }); } catch (e) { /* kept on this browser */ }
    paint(); if (typeof window.vlPaintChecks === 'function') window.vlPaintChecks();
  };
  window.vlFpDraft = async function (k) {
    if (S.draftBusy) return; var who = '', about = '', kind = 'email';
    var i = +k.replace(/\D/g, '');
    if (k.indexOf('biz') === 0 && S.biz && S.biz[i]) { who = S.biz[i].name; about = 'A local business. What it does: ' + (S.biz[i].what || '') + '. How it gives: ' + (S.biz[i].giving || 'not known') + '.'; }
    else if (k.indexOf('won') === 0 && S.won && S.won.won && S.won.won[i]) { var w = S.won.won[i]; who = w.supplier; about = 'It won a public contract from ' + w.buyer + ' ("' + w.title + '"' + (w.value ? ', ' + gbp(w.value) : '') + '). Suggest how the charity could help it deliver local community benefit or act as a local delivery partner.'; }
    else if (k.indexOf('tr') === 0 && S.trusts && S.trusts.trusts && S.trusts.trusts[i]) { var t = S.trusts.trusts[i]; who = t.name; kind = 'letter'; about = 'A grant-making charity that gives in ' + (t.areas || 'the area') + ' and spends about ' + gbp(t.spending) + ' a year. It may have no application form.'; }
    if (!who) return;
    S.draftBusy = k; paint();
    var s = setup(), name = (currentOrg && currentOrg.name) || 'our charity', what = (typeof bdWhat === 'function' ? bdWhat().join(', ') : '') || 'community work';
    var prof = ''; try { prof = typeof getOrgProfile === 'function' ? String(getOrgProfile() || '').slice(0, 900) : ''; } catch (e) { prof = ''; }
    try {
      S.draft[k] = String(await callClaude('You write a first-approach ' + kind + ' from a small UK charity. Plain English, warm and specific, under 170 words. Say who the charity is, why you are writing to THIS organisation, one clear ask (a short conversation, or how to apply), and thank them. Use only the facts given: never invent a figure, a name, a past relationship or a project. Leave [your name] and [your role] for the sender to fill in. Plain text, no markdown.',
        'FROM: ' + name + ', working in ' + (s.area || 'our area') + ' on ' + what + '.' + (prof ? '\nABOUT US:\n' + prof : '') + '\n\nTO: ' + who + '\nABOUT THEM: ' + about, 500, false, { purpose: 'bd_approach' }) || '').trim() || 'Nothing came back. Try again.';
    } catch (e) { S.draft[k] = e && e.message === 'AI_PLAN_GATE' ? '' : 'Couldn’t write it just now: ' + ((e && e.message) || e); }
    S.draftBusy = ''; paint();
  };
  window.vlFpCopy = function (k) { try { navigator.clipboard.writeText(S.draft[k] || ''); } catch (e) { /* select and copy */ } };

  // ── 3. Watch: what changed since yesterday ────────────────────
  var alerts = [];
  async function watch() {
    var w = load('watch'), today = A().today();
    if (w && w.date === today) { alerts = w.alerts || []; return; }
    var s = typeof bdSetupGet === 'function' ? bdSetupGet() : {};
    var saved = (typeof _bdSavedList === 'function' ? _bdSavedList() : []).map(function (x) { var o = (x && x.o) || x || {}; return { funder: o.funder, programme: o.programme, url: o.url }; }).filter(function (x) { return /^https?:\/\//i.test(x.url || ''); });
    if (!saved.length && !(s.what || []).length) { keep('watch', { date: today, alerts: [] }); return; }
    try { var r = await post({ action: 'watch', saved: saved, what: s.what || [], area: s.area || '', since: w && w.date });
      alerts = (r && r.alerts) || []; keep('watch', { date: today, alerts: alerts });
      if (alerts.length && typeof window.vlPaintChecks === 'function') window.vlPaintChecks();
    } catch (e) { /* tomorrow */ }
  }
  function checks() {
    var out = alerts.map(function (a) { return { lvl: a.lvl === 'amber' ? 'amber' : 'info', page: 'bd', text: a.text }; });
    var left = owedLeft(), un = owedUnanswered();
    if (left) out.push({ lvl: 'amber', page: 'bd', text: left + ' relief' + (left === 1 ? '' : 's') + ' or scheme' + (left === 1 ? '' : 's') + ' you said you don’t claim yet: see “Money you may already be owed” in Find funding' });
    else if (un === OWED.length) out.push({ lvl: 'info', page: 'bd', text: 'A five-minute check: money your charity may already be owed (Find funding)' });
    return out;
  }

  // ── start ─────────────────────────────────────────────────────
  var tries = 0, started = false;
  (function wait() {
    if (window.vlAO && window.vlAO.on() && $('ao-ask-btn') && typeof _postJSON === 'function') {
      if (started) return; started = true;
      if (typeof isAdviserRole === 'function' && isAdviserRole()) return;
      S.biz = load('biz'); S.won = load('gov');
      var prev = window.vlExtraChecks; window.vlExtraChecks = function () { var o = []; try { o = (typeof prev === 'function' ? prev() : []) || []; } catch (e) { o = []; } return o.concat(checks()); };
      setInterval(function () { var pg = $('page-bd'); if (pg && pg.classList.contains('active')) paint(); }, 1500);
      setTimeout(watch, 4000);
      return;
    }
    if (++tries > 120) return; setTimeout(wait, 500);
  })();
  if (window.__VORLANA_TEST) window.__fpTest = { S: S, OWED: OWED, checks: checks, parseList: parseList, paint: paint };
})();
