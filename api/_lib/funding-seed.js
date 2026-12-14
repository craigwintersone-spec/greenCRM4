// api/_lib/funding-seed.js — Vorlana's own funder list.
// A starting list of funders a UK charity should not miss: the Lottery distributors, well-known trusts, company schemes,
// landfill funds, match-funding campaigns and all 48 community foundations. It is the floor under the live search, not the
// whole market. Every entry is still read on the funder's own page before it is shown as open (agents.js, the page check),
// so the figures here are a guide and the funder's page is the last word.
//   themes use the Find funding keys: employability circular growing environment wellbeing young older justice migrants
//   disability community arts digital housing, or 'any'.  nations: england scotland wales ni.
//   kind: lottery | trust | company | landfill | match | club.  charityOnly: registered charities only.
//   incomeMax: the funder's own income ceiling, where it states one.  near: only pays near its own stores or sites.
//   ask: no web page can say what is open (a local club, a foundation with many small funds): shown as "ask them", not page-checked.
// Links go to the funder's own grants or apply page, not its home page, so the page check has something to read. Last checked December 2026.
const ALL = ['england', 'scotland', 'wales', 'ni'];
const FUNDS = [
  // ── Lottery distributors ──
  { f: 'The National Lottery Community Fund', p: 'National Lottery Awards for All England', kind: 'lottery', url: 'https://www.tnlcommunityfund.org.uk/funding/programmes/national-lottery-awards-for-all-england', value: '£300 to £20,000', deadline: 'rolling', themes: ['any'], nations: ['england'], why: 'A quick, flexible grant for community projects lasting up to two years.', catch: 'decisions take about 16 weeks' },
  { f: 'The National Lottery Community Fund', p: 'National Lottery Awards for All Scotland', kind: 'lottery', url: 'https://www.tnlcommunityfund.org.uk/funding/scotland', value: '', deadline: 'rolling', themes: ['any'], nations: ['scotland'], why: 'A quick, flexible grant for community projects.' },
  { f: 'The National Lottery Community Fund', p: 'National Lottery Awards for All Wales', kind: 'lottery', url: 'https://www.tnlcommunityfund.org.uk/funding/wales', value: '', deadline: 'rolling', themes: ['any'], nations: ['wales'], why: 'A quick, flexible grant for community projects.' },
  { f: 'The National Lottery Community Fund', p: 'National Lottery Awards for All Northern Ireland', kind: 'lottery', url: 'https://www.tnlcommunityfund.org.uk/funding/northern-ireland', value: '', deadline: 'rolling', themes: ['any'], nations: ['ni'], why: 'A quick, flexible grant for community projects.' },
  { f: 'The National Lottery Community Fund', p: 'Reaching Communities England', kind: 'lottery', url: 'https://www.tnlcommunityfund.org.uk/funding/programmes/reaching-communities-england', value: 'from £20,001', deadline: 'rolling', themes: ['any'], nations: ['england'], minSize: 'small', why: 'A larger grant, for up to five years, for work that brings people together or helps them early.', catch: 'single-region projects only' },
  { f: 'The National Lottery Heritage Fund', p: 'National Lottery Heritage Grants', kind: 'lottery', url: 'https://www.heritagefund.org.uk/funding', value: '', deadline: 'rolling', themes: ['arts', 'environment'], nations: ALL, why: 'Funds projects that look after heritage, including nature, places, stories and traditions.' },
  { f: 'Arts Council England', p: 'National Lottery Project Grants', kind: 'lottery', url: 'https://www.artscouncil.org.uk/ProjectGrants', value: '', deadline: 'rolling', themes: ['arts'], nations: ['england'], why: 'Funds arts, museums and libraries projects that reach people and communities.' },
  { f: 'Sport England', p: 'Movement Fund', kind: 'lottery', url: 'https://www.sportengland.org/funding-and-campaigns/our-funding/movement-fund', value: '£300 to £15,000', deadline: 'rolling', themes: ['wellbeing', 'young', 'older', 'disability', 'community'], nations: ['england'], why: 'Funds projects that help people who are least active to move more.', catch: 'may be offered as a crowdfunding pledge, not a grant' },
  // ── Trusts and foundations ──
  { f: 'BBC Children in Need', p: 'Project Costs and Core Costs grants', kind: 'trust', url: 'https://www.bbcchildreninneed.co.uk/grants/apply/', value: 'up to £40,000 a year for three years', deadline: 'rolling', themes: ['young'], nations: ALL, incomeMax: 2000000, why: 'Funds work with children and young people aged 18 and under who face disadvantage.', catch: 'one grant at a time; under-18s only' },
  { f: 'Garfield Weston Foundation', p: 'Regular Grants', kind: 'trust', url: 'https://garfieldweston.org/for-grant-applicants/how-to-apply/', value: 'under £100,000', deadline: 'rolling', themes: ['any'], nations: ALL, charityOnly: true, why: 'Funds core costs, projects and capital across welfare, youth, community, arts and environment.', catch: 'registered charities only; decisions take 4 to 6 months' },
  { f: 'Paul Hamlyn Foundation', p: 'Youth Fund', kind: 'trust', url: 'https://www.phf.org.uk/funds/youth-fund/', value: '£30,000 to £50,000 a year for three years', deadline: 'rolling', themes: ['young'], nations: ALL, minSize: 'micro', incomeMax: 3500000, why: 'Core funding for organisations working with young people aged 14 to 25 who face inequity.', catch: 'at least half your work must be with 14 to 25s' },
  { f: 'Esmée Fairbairn Foundation', p: 'Grants', kind: 'trust', url: 'https://esmeefairbairn.org.uk/applying-for-a-grant/', value: '', deadline: 'rolling', themes: ['environment', 'arts', 'community', 'young', 'justice', 'migrants'], nations: ALL, minSize: 'small', why: 'Larger, longer grants for work that aims to change things for nature, fairness or communities.', catch: 'expression of interest first; looks for wider change' },
  { f: 'Henry Smith Foundation', p: 'Funding programmes', kind: 'trust', url: 'https://henrysmith.foundation/', value: '', deadline: '', themes: ['wellbeing', 'housing', 'justice', 'young', 'migrants'], nations: ALL, why: 'Funds organisations helping people through hard transitions: early years families, building independence, and rebuilding after abuse, displacement or prison.', catch: 'separate funds open in rounds, each with its own deadline' },
  { f: 'Lloyds Bank Foundation for England and Wales', p: 'Funding for small and local charities', kind: 'trust', url: 'https://www.lloydsbankfoundation.org.uk/funding', value: '', deadline: '', themes: ['wellbeing', 'housing', 'justice', 'migrants', 'disability'], nations: ['england', 'wales'], charityOnly: true, incomeMax: 500000, why: 'Unrestricted funding and support for small charities helping people through complex issues.', catch: 'opens in rounds, each with its own theme' },
  { f: 'The Clothworkers\' Foundation', p: 'Open Grants Programme', kind: 'trust', url: 'https://www.clothworkersfoundation.org.uk/apply-for-a-grant', value: '', deadline: 'rolling', themes: ['disability', 'older', 'young', 'housing', 'justice', 'wellbeing', 'community'], nations: ALL, why: 'Pays for buildings, fittings, equipment and vehicles for charities working with disadvantaged people.', catch: 'capital costs only' },
  { f: 'Bernard Sunley Foundation', p: 'Grants', kind: 'trust', url: 'https://bernardsunley.org/grants', value: '', deadline: 'rolling', themes: ['community', 'young', 'older', 'wellbeing', 'disability'], nations: ['england', 'wales'], charityOnly: true, why: 'Pays towards buildings, refurbishment, equipment and minibuses for community charities.', catch: 'capital projects of £10,000 or more only' },
  { f: 'Forte Charitable Foundation (formerly Trusthouse)', p: 'Small and Major Grants', kind: 'trust', url: 'https://www.fortecharitablefoundation.org.uk/', value: '£2,000 to £100,000', deadline: 'rolling', themes: ['community', 'young', 'older', 'wellbeing'], nations: ALL, incomeMax: 500000, why: 'Funds small, local organisations in areas of high deprivation: community support, and family support for larger grants.', catch: 'your area must be among the most deprived; no CICs' },
  { f: 'Masonic Charitable Foundation', p: 'Charity grants', kind: 'trust', url: 'https://mcf.org.uk/get-support/grants-to-charities/', value: '', deadline: 'rolling', themes: ['young', 'older'], nations: ['england', 'wales'], charityOnly: true, why: 'Funds charities helping children and young people or people in later life.' },
  { f: 'People\'s Postcode Lottery trusts', p: 'Community grants', kind: 'trust', url: 'https://www.postcodelottery.co.uk/good-causes', value: '', deadline: '', themes: ['any'], nations: ['england', 'scotland', 'wales'], incomeMax: 1000000, why: 'Unrestricted grants for smaller charities and community groups, through a trust for your region.', catch: 'opens for short windows through the year' },
  { f: 'Youth Endowment Fund', p: 'Grant rounds', kind: 'trust', url: 'https://youthendowmentfund.org.uk/grants/', value: '', deadline: '', themes: ['young', 'justice'], nations: ['england', 'wales'], minSize: 'small', why: 'Funds and evaluates work that keeps children and young people safe from violence.', catch: 'themed rounds; projects are independently evaluated' },
  // ── Company schemes ──
  { f: 'Tesco (with Groundwork UK)', p: 'Tesco Stronger Starts', kind: 'company', url: 'https://tescostrongerstarts.org.uk/apply-for-a-grant', value: 'up to £1,500', deadline: 'rolling', themes: ['young', 'growing'], nations: ALL, why: 'Small grants for projects that give children access to healthy food.', catch: 'small grant; shoppers vote in store' },
  { f: 'Greggs Foundation', p: 'Community Action Fund', kind: 'company', url: 'https://www.greggsfoundation.org.uk/grants/community-funding', value: '£20,000 a year for up to three years', deadline: '', themes: ['community', 'wellbeing', 'growing', 'young', 'older'], nations: ALL, incomeMax: 1000000, why: 'Core funding for local organisations meeting direct local need.', catch: 'only certain areas each round' },
  { f: 'Morrisons Foundation', p: 'Grants', kind: 'company', url: 'https://www.morrisonsfoundation.com/', value: 'up to £10,000', deadline: '', themes: ['any'], nations: ['england', 'scotland', 'wales'], charityOnly: true, why: 'Funds capital spend or direct project delivery that improves people\'s lives.' },
  { f: 'Asda Foundation', p: 'Grants', kind: 'company', url: 'https://asdafoundation.org/our-grants/', value: '', deadline: '', themes: ['community', 'young', 'older', 'wellbeing', 'growing'], nations: ALL, near: 'an Asda store', why: 'Small grants for local groups, decided with your nearest store.', catch: 'themed funds open in windows through the year; some go through your store\'s Community Champion' },
  { f: 'Co-op', p: 'Local Community Fund', kind: 'company', url: 'https://www.coop.co.uk/local-community-fund', value: '', deadline: '', themes: ['community', 'wellbeing', 'young', 'growing', 'environment'], nations: ALL, near: 'a Co-op store', why: 'Co-op members choose local causes to share a yearly pot.', catch: 'opens once a year' },
  { f: 'Screwfix Foundation', p: 'Grants', kind: 'company', url: 'https://www.screwfix.com/help/screwfixfoundation/', value: 'up to £5,000', deadline: 'rolling', themes: ['any'], nations: ALL, charityOnly: true, why: 'Pays to fix, repair, maintain and improve buildings used by people in need.', catch: 'building and facilities work only' },
  // ── Landfill and environmental funds ──
  { f: 'Veolia Environmental Trust', p: 'Community Grants', kind: 'landfill', url: 'https://www.veoliatrust.org/apply-for-funding/', value: '£10,000 to £75,000', deadline: '', themes: ['community', 'environment', 'growing', 'circular'], nations: ['england'], near: 'a qualifying Veolia site', why: 'Pays for building work and outdoor spaces the community uses.', catch: 'building work only; you pay 10% back to release the grant' },
  { f: 'Biffa Award', p: 'Grants', kind: 'landfill', url: 'https://www.biffa-award.org/', value: '', deadline: '', themes: ['community', 'environment'], nations: ['england', 'ni'], near: 'a Biffa operation', why: 'Pays for community buildings, recreation and nature projects.', catch: 'building and site work only, near a Biffa operation' },
  { f: 'SUEZ Communities Fund (run by Grantscape)', p: 'Community grants', kind: 'landfill', url: 'https://grantscape.org.uk/fund/suez-communities-fund/', value: '£3,000 to £50,000', deadline: '', themes: ['community', 'environment'], nations: ['england', 'scotland'], near: 'a qualifying SUEZ site', why: 'Pays for improvements to community buildings and outdoor spaces.', catch: 'physical improvements only, near a SUEZ site' },
  { f: 'FCC Communities Foundation', p: 'Community Action Fund', kind: 'landfill', url: 'https://fcccommunitiesfoundation.org.uk/', value: '', deadline: '', themes: ['community', 'environment'], nations: ['england', 'scotland'], near: 'an FCC Environment site', why: 'Pays for community buildings, play areas and outdoor spaces.', catch: 'capital projects only, within 10 miles of an FCC site' },
  // ── Match funding and crowdfunding ──
  { f: 'Aviva Foundation', p: 'Communities Fund', kind: 'match', url: 'https://www.aviva.com/sustainability/aviva-foundation', value: 'up to £25,000', deadline: '', themes: ['environment', 'growing', 'circular', 'community'], nations: ALL, incomeMax: 1000000, why: 'Matches what you raise from supporters, for financial wellbeing or climate action projects.', catch: 'match funding through Crowdfunder: you raise money from supporters first' },
  { f: 'Big Give', p: 'Match funding campaigns', kind: 'match', url: 'https://biggive.org/', value: '', deadline: '', themes: ['any'], nations: ALL, charityOnly: true, why: 'Donations to your charity are doubled during a campaign week, such as the Christmas Challenge.', catch: 'you apply months before the campaign week' },
  { f: 'Crowdfunder', p: 'Extra funding from partners', kind: 'match', url: 'https://www.crowdfunder.co.uk/funds', value: '', deadline: '', themes: ['any'], nations: ALL, why: 'Councils and companies add money to crowdfunding projects that fit their priorities.', catch: 'you must run a crowdfunding campaign' },
  // ── Service clubs ──
  { f: 'Rotary in Great Britain and Ireland', p: 'Your local Rotary club', kind: 'club', url: 'https://www.rotarygbi.org/', value: '', deadline: 'rolling', themes: ['any'], nations: ALL, why: 'Local clubs give small sums and volunteer time to causes in their own town.', catch: 'ask your local club directly; small amounts, quick decisions', ask: true },
  { f: 'Lions Clubs', p: 'Your local Lions club', kind: 'club', url: 'https://lionsclubs.co/', value: '', deadline: 'rolling', themes: ['any'], nations: ALL, why: 'Local clubs fund small, practical needs for groups in their community.', catch: 'ask your local club directly; small amounts', ask: true }
];

// All 48 UK community foundations (UK Community Foundations network), with the places each covers.
// r: region as Contracts Finder names it. k: place names that mean "this is ours".
const CF = [
  ['Forever Notts (Community Foundation for Nottinghamshire)', 'East Midlands', 'forevernotts.com', 'nottingham nottinghamshire mansfield newark'],
  ['Northamptonshire Community Foundation', 'East Midlands', 'ncf.uk.com', 'northampton northamptonshire kettering corby wellingborough'],
  ['Leicestershire and Rutland Community Foundation', 'East Midlands', 'llrcommunityfoundation.org.uk', 'leicester leicestershire rutland loughborough'],
  ['Foundation Derbyshire', 'East Midlands', 'foundationderbyshire.org', 'derby derbyshire chesterfield'],
  ['Lincolnshire Community Foundation', 'East Midlands', 'lincolnshirecf.co.uk', 'lincoln lincolnshire boston grantham skegness'],
  ['Suffolk Community Foundation', 'East of England', 'suffolkcf.org.uk', 'suffolk ipswich lowestoft'],
  ['Norfolk Community Foundation', 'East of England', 'norfolkfoundation.com', 'norfolk norwich'],
  ['Bedfordshire and Luton Community Foundation', 'East of England', 'blcf.org.uk', 'bedford bedfordshire luton'],
  ['Hertfordshire Community Foundation', 'East of England', 'hertscf.org.uk', 'hertfordshire watford stevenage'],
  ['Essex Community Foundation', 'East of England', 'essexcommunityfoundation.org.uk', 'essex southend thurrock colchester chelmsford basildon'],
  ['Cambridgeshire Community Foundation', 'East of England', 'cambscf.org.uk', 'cambridgeshire cambridge peterborough huntingdon fenland wisbech'],
  ['The London Community Foundation', 'London', 'londoncf.org.uk', 'london lambeth southwark croydon camden islington haringey brent ealing lewisham greenwich'],
  ['East End Community Foundation', 'London', 'eastendcf.org', 'tower hamlets hackney newham east london'],
  ['Point North', 'North East', 'pointnorth.org.uk', 'county durham durham darlington'],
  ['Community Foundation North East', 'North East', 'communityfoundation.org.uk', 'newcastle gateshead sunderland tyneside tyne and wear northumberland'],
  ['Forever Manchester', 'North West', 'forevermanchester.com', 'manchester salford bolton bury oldham rochdale stockport tameside trafford wigan'],
  ['Cumbria Community Foundation', 'North West', 'cumbriafoundation.org', 'cumbria carlisle barrow kendal'],
  ['Community Foundation for Merseyside', 'North West', 'cfmerseyside.org.uk', 'merseyside liverpool wirral sefton knowsley st helens'],
  ['Community Foundation for Lancashire', 'North West', 'lancsfoundation.org.uk', 'lancashire preston blackpool blackburn burnley lancaster'],
  ['Cheshire Community Foundation', 'North West', 'cheshirecommunityfoundation.org.uk', 'cheshire chester warrington crewe'],
  ['Community Foundation for Northern Ireland', 'Northern Ireland', 'communityfoundationni.org', 'northern ireland belfast derry londonderry'],
  ['Foundation Scotland', 'Scotland', 'foundationscotland.org.uk', 'scotland glasgow edinburgh aberdeen dundee highland fife'],
  ['Sussex Community Foundation', 'South East', 'sussexgiving.org.uk', 'sussex brighton hove hastings eastbourne worthing crawley'],
  ['Oxfordshire Community Foundation', 'South East', 'oxfordshire.org', 'oxford oxfordshire banbury'],
  ['Milton Keynes Community Foundation', 'South East', 'mkcommunityfoundation.co.uk', 'milton keynes'],
  ['Kent Community Foundation', 'South East', 'kentcf.org.uk', 'kent medway maidstone canterbury'],
  ['Hampshire and the Isle of Wight Community Foundation', 'South East', 'hiwcf.com', 'hampshire southampton portsmouth isle of wight winchester basingstoke'],
  ['Community Foundation for Surrey', 'South East', 'cfsurrey.org.uk', 'surrey guildford woking'],
  ['Heart of Bucks Community Foundation', 'South East', 'heartofbucks.org', 'buckinghamshire aylesbury wycombe'],
  ['Berkshire Community Foundation', 'South East', 'berkshirecf.org', 'berkshire reading slough bracknell newbury'],
  ['Somerset Community Foundation', 'South West', 'somersetcf.org.uk', 'somerset taunton yeovil'],
  ['Quartet Community Foundation', 'South West', 'quartetcf.org.uk', 'bristol bath north somerset south gloucestershire'],
  ['Gloucestershire Community Foundation', 'South West', 'gloucestershirecf.org.uk', 'gloucestershire gloucester cheltenham stroud'],
  ['Dorset Community Foundation', 'South West', 'dorsetcommunityfoundation.org', 'dorset bournemouth poole weymouth'],
  ['Devon Community Foundation', 'South West', 'devoncf.com', 'devon plymouth exeter torbay'],
  ['Cornwall Community Foundation', 'South West', 'cornwallcommunityfoundation.com', 'cornwall truro scilly'],
  ['Wiltshire and Swindon Community Foundation', 'South West', 'wscf.org.uk', 'wiltshire swindon salisbury'],
  ['Community Foundation Wales', 'Wales', 'communityfoundationwales.org.uk', 'wales cardiff swansea newport wrexham'],
  ['Worcestershire Community Foundation', 'West Midlands', 'worcscf.org.uk', 'worcestershire worcester redditch kidderminster'],
  ['Herefordshire Community Foundation', 'West Midlands', 'herefordshirecf.org', 'herefordshire hereford'],
  ['Heart of England Community Foundation', 'West Midlands', 'heartofenglandcf.co.uk', 'coventry warwickshire birmingham solihull black country dudley sandwell walsall wolverhampton'],
  ['Community Foundation for Staffordshire', 'West Midlands', 'staffordshire.foundation', 'staffordshire stoke stafford'],
  ['Community Foundation for Shropshire', 'West Midlands', 'shropshire.foundation', 'shropshire telford shrewsbury'],
  ['Two Ridings Community Foundation', 'Yorkshire and the Humber', 'tworidingscf.org.uk', 'york north yorkshire hull east riding harrogate scarborough'],
  ['South Yorkshire\'s Community Foundation', 'Yorkshire and the Humber', 'sycf.org.uk', 'south yorkshire sheffield rotherham barnsley doncaster'],
  ['One Community Foundation', 'Yorkshire and the Humber', 'one-community.org.uk', 'kirklees huddersfield dewsbury batley'],
  ['Leeds Community Foundation', 'Yorkshire and the Humber', 'leedscf.org.uk', 'leeds bradford west yorkshire wakefield'],
  ['Community Foundation for Calderdale', 'Yorkshire and the Humber', 'cffc.co.uk', 'calderdale halifax']
];

const low = s => String(s || '').toLowerCase();
function nationOf(area) {
  const a = low(area);
  if (/scotland|glasgow|edinburgh|aberdeen|dundee|highland|fife/.test(a)) return 'scotland';
  if (/\bwales\b|cardiff|swansea|newport|wrexham|cymru/.test(a)) return 'wales';
  if (/northern ireland|belfast|derry/.test(a)) return 'ni';
  return 'england';
}
// The community foundation(s) for an area, by the place names in it
function foundationsFor(area) {
  const a = ' ' + low(area).replace(/[^a-z ]+/g, ' ') + ' ';
  return CF.filter(c => phrases(c[3]).some(p => a.includes(' ' + p + ' ')));
}
// place names can be more than one word ("milton keynes", "isle of wight"): try the whole list as words and as known phrases
const PHRASES = ['milton keynes', 'isle of wight', 'tower hamlets', 'east london', 'county durham', 'tyne and wear', 'st helens', 'northern ireland', 'north somerset', 'south gloucestershire', 'black country', 'north yorkshire', 'east riding', 'south yorkshire', 'west yorkshire'];
function phrases(k) {
  let s = ' ' + k + ' '; const out = [];
  PHRASES.forEach(p => { if (s.includes(' ' + p + ' ')) { out.push(p); s = s.replace(' ' + p + ' ', ' '); } });
  return out.concat(s.trim().split(/\s+/).filter(w => w.length > 3));
}
const SIZES = ['micro', 'small', 'medium', 'large'], SIZE_TOP = { micro: 100000, small: 500000, medium: 2000000, large: 1e12 }, SIZE_FLOOR = { micro: 0, small: 100000, medium: 500000, large: 2000000 };

// The entries that fit an organisation: where it works, what it does, its size and its type
function match(q) {
  q = q || {};
  const nation = nationOf(q.area), themes = (q.what || []).map(low), size = SIZES.includes(q.size) ? q.size : 'micro';
  const isCharity = /charit|cio/i.test(q.type || 'Registered charity');
  const out = [];
  foundationsFor(q.area).forEach(c => out.push({ funder: c[0], programme: 'Local grants', kind: 'community_foundation', lane: 'Trusts, foundations and the Lottery', url: 'https://' + c[2] + '/', value: '', deadline: '',
    fit: 'Your local community foundation. It runs several funds for groups in your area, often with a simple form.', score: 4, region: c[1], seed: true, ask: true }));
  FUNDS.forEach(f => {
    if (!f.nations.includes(nation)) return;
    if (f.charityOnly && !isCharity) return;
    if (f.incomeMax && SIZE_FLOOR[size] >= f.incomeMax) return;
    if (f.minSize && SIZES.indexOf(size) < SIZES.indexOf(f.minSize)) return;
    const any = f.themes.includes('any'), hit = f.themes.filter(t => themes.includes(t));
    if (!any && !hit.length) return;
    const catchTxt = [f.catch, f.near ? 'you need to be near ' + f.near : ''].filter(Boolean).join('; ');
    out.push({ funder: f.f, programme: f.p, kind: f.kind, ask: !!f.ask, url: f.url, value: f.value || '', deadline: f.deadline || '', fit: f.why, catch: catchTxt, eligibility: f.charityOnly ? 'Registered charities only.' : '',
      score: f.kind === 'club' ? 2 : (hit.length || f.kind === 'lottery' ? 4 : 3) - (f.near ? 1 : 0) - (/capital|building/.test(f.catch || '') ? 1 : 0), seed: true });
  });
  // the strongest dozen: the local foundation first, then best fit, without company schemes or crowdfunding crowding out grants
  const cap = { company: 3, landfill: 1, match: 2, club: 1 }, used = {}, max = q.max || 14;
  return out.sort((a, b) => b.score - a.score).filter(o => { if (cap[o.kind] == null) return true; used[o.kind] = (used[o.kind] || 0) + 1; return used[o.kind] <= cap[o.kind]; }).slice(0, max);
}
function regionFor(area) { const c = foundationsFor(area)[0]; return c ? c[1] : ''; }

module.exports = { FUNDS, CF, match, nationOf, foundationsFor, regionFor };
