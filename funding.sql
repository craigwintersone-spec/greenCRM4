-- funding.sql — run once in the Supabase SQL editor (safe to run again).
-- Two tables behind Find funding. Both are read and written only by Vorlana's own server code (/api/funding),
-- never straight from the browser, so they have row level security on and no policies.

-- 1. A short-term store for answers from 360Giving and Contracts Finder, so repeat searches are fast and polite to those services
create table if not exists funding_cache (
  key        text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
alter table funding_cache enable row level security;

-- 2. Grant-making charities from the Charity Commission register ("Trusts to write to").
--    Filled by tools/load-grantmakers.js. Until that has run, the page says the register has not been loaded.
create table if not exists funding_grantmakers (
  charity_number text primary key,
  name           text not null,
  income         numeric,
  spending       numeric,
  website        text,
  postcode       text,
  areas          text,
  what           text,
  updated_at     timestamptz not null default now()
);
alter table funding_grantmakers enable row level security;
create index if not exists funding_grantmakers_spending on funding_grantmakers (spending desc);

notify pgrst, 'reload schema';
