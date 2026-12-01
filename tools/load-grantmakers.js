// tools/load-grantmakers.js — fills funding_grantmakers from the Charity Commission's public register extract.
// The register is too big for a web request, so this runs on a computer or as a scheduled job, about once a month.
//
//   1. Download and unzip three files from https://register-of-charities.charitycommission.gov.uk/register/full-register-download
//      (the "text" versions): charity, charity_classification, charity_area_of_operation
//   2. SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node tools/load-grantmakers.js publicextract.charity.txt publicextract.charity_classification.txt publicextract.charity_area_of_operation.txt
//      Add --dry to see what it would load without writing anything.
//
// It keeps registered charities that say they make grants to organisations and spend at least £5,000 a year.
// Register data: Charity Commission for England and Wales.
'use strict';
const fs = require('fs'), readline = require('readline');
const args = process.argv.slice(2), DRY = args.includes('--dry'), files = args.filter(a => !a.startsWith('--'));
if (files.length < 3) { console.error('Give three files: charity, classification, area of operation. See the top of this file.'); process.exit(1); }
const URL_ = process.env.SUPABASE_URL || '', KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
if (!DRY && (!URL_ || !KEY)) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or add --dry.'); process.exit(1); }

// Read a tab-separated file with a header row, one row at a time
async function rows(file, need, each) {
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  let head = null, idx = {}, n = 0;
  for await (const line of rl) {
    const cells = line.replace(/^﻿/, '').split('\t');
    if (!head) {
      head = cells.map(c => c.trim().toLowerCase());
      need.forEach(k => { idx[k] = head.indexOf(k); });
      const missing = need.filter(k => idx[k] < 0);
      if (missing.length) throw new Error(file + ' has no column called ' + missing.join(', ') + '. Its columns are: ' + head.join(', '));
      continue;
    }
    const r = {}; need.forEach(k => { r[k] = (cells[idx[k]] || '').trim(); });
    each(r); n++;
  }
  return n;
}
const main = r => r.linked_charity_number === '0' || r.linked_charity_number === '';

(async () => {
  const makers = new Set();
  await rows(files[1], ['registered_charity_number', 'linked_charity_number', 'classification_description'], r => {
    if (main(r) && /makes grants to organisations/i.test(r.classification_description)) makers.add(r.registered_charity_number);
  });
  console.log(makers.size + ' charities say they make grants to organisations');
  const what = {};
  await rows(files[1], ['registered_charity_number', 'linked_charity_number', 'classification_type', 'classification_description'], r => {
    if (main(r) && makers.has(r.registered_charity_number) && /^what$/i.test(r.classification_type)) (what[r.registered_charity_number] = what[r.registered_charity_number] || []).push(r.classification_description);
  });
  const areas = {};
  await rows(files[2], ['registered_charity_number', 'linked_charity_number', 'geographic_area_description'], r => {
    if (main(r) && makers.has(r.registered_charity_number) && r.geographic_area_description) (areas[r.registered_charity_number] = areas[r.registered_charity_number] || []).push(r.geographic_area_description);
  });
  const out = [];
  await rows(files[0], ['registered_charity_number', 'linked_charity_number', 'charity_name', 'charity_registration_status', 'latest_income', 'latest_expenditure', 'charity_contact_postcode', 'charity_contact_web'], r => {
    if (!main(r) || !makers.has(r.registered_charity_number) || !/^registered$/i.test(r.charity_registration_status)) return;
    const spend = parseFloat(r.latest_expenditure) || 0; if (spend < 5000) return;
    let web = r.charity_contact_web; if (web && !/^https?:\/\//i.test(web)) web = 'https://' + web;
    out.push({ charity_number: r.registered_charity_number, name: r.charity_name.replace(/\s+/g, ' ').slice(0, 200), income: parseFloat(r.latest_income) || 0, spending: spend, website: (web || '').slice(0, 300), postcode: r.charity_contact_postcode.slice(0, 12),
      areas: (areas[r.registered_charity_number] || []).slice(0, 40).join(', ').slice(0, 1500), what: (what[r.registered_charity_number] || []).join(', ').slice(0, 600), updated_at: new Date().toISOString() });
  });
  console.log(out.length + ' registered grant-makers spending £5,000 or more a year');
  if (DRY) { console.log(JSON.stringify(out.slice(0, 5), null, 1)); return; }
  for (let i = 0; i < out.length; i += 500) {
    const r = await fetch(URL_ + '/rest/v1/funding_grantmakers?on_conflict=charity_number', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(out.slice(i, i + 500)) });
    if (!r.ok) throw new Error('Supabase said ' + r.status + ': ' + (await r.text()).slice(0, 300));
    process.stdout.write('\rsaved ' + Math.min(out.length, i + 500) + ' of ' + out.length);
  }
  console.log('\nDone.');
})().catch(e => { console.error('\nStopped: ' + e.message); process.exit(1); });
