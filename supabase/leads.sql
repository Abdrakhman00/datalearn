-- Email list (the early-access form and the lesson unlock form).
-- Run once in Supabase → SQL Editor → New query → Run. Safe to run again.
--
-- Row level security: the site's publishable key can only INSERT. Nobody can
-- read, change or delete the list through the website; you see it in the
-- Supabase dashboard (Table Editor → leads).

create table if not exists public.leads (
  id bigint generated always as identity primary key,
  email text not null unique check (char_length(email) <= 254),
  source text not null default 'unknown',
  locale text,
  created_at timestamptz not null default now()
);

-- "Send me one short SQL lesson a week" (unticked by default).
alter table public.leads add column if not exists weekly_lessons boolean not null default false;

alter table public.leads enable row level security;

drop policy if exists "anon can insert leads" on public.leads;
create policy "anon can insert leads" on public.leads
  for insert to anon with check (true);

grant insert on public.leads to anon;
