-- Sauti Mtaani Nairobi — initial schema
-- Supabase Postgres. Apply via Supabase SQL editor / supabase db push.
-- Privacy: stores ONLY salted digests (ip_digest, browser_digest).
-- Never store raw IPs, raw UA strings, surnames, IDs, phones, addresses, GPS.

-- ============ extensions / helpers ============
create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ============ core tables ============

create table public.consent_versions (
  version text primary key,
  text text not null,
  is_active boolean not null default false,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.voters (
  id uuid primary key default gen_random_uuid(),
  ward_slug text not null,
  ward_name text not null,
  constituency text not null,
  age_band text not null check (age_band in ('18–24','25–34','35–44','45–54','55+','Prefer not to say')),
  gender text not null check (gender in ('Female','Male','Prefer not to say')),
  first_name text check (first_name is null or char_length(first_name) <= 60),
  consent_text_version text not null references public.consent_versions(version),
  consent_timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index idx_voters_ward on public.voters(ward_slug);

create table public.staff_profiles (
  user_id uuid primary key,
  role text not null check (role in ('viewer','editor','admin')),
  created_at timestamptz not null default now()
);

create table public.polls (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 5 and 200),
  description text not null default '',
  intro text not null default '',
  status text not null default 'draft' check (status in ('draft','live','closed')),
  opens_at timestamptz,
  closes_at timestamptz,
  is_perennial boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_polls_status on public.polls(status);
drop trigger if exists trg_polls_updated on public.polls;
create trigger trg_polls_updated before update on public.polls
  for each row execute function public.set_updated_at();

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  type text not null check (type in ('single_choice','multi_choice','star_rating','emoji_scale','open_text')),
  prompt text not null,
  is_required boolean not null default true,
  display_order int not null default 0,
  max_choices int,
  allow_other boolean not null default false,
  created_at timestamptz not null default now(),
  unique(poll_id, display_order)
);
create index idx_questions_poll on public.questions(poll_id);

create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null,
  display_order int not null default 0,
  unique(question_id, display_order)
);
create index idx_options_question on public.question_options(question_id);

create table public.poll_submissions (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  voter_id uuid not null references public.voters(id) on delete restrict,
  ward_slug text not null,
  age_band text not null,
  gender text not null,
  submitted_at timestamptz not null default now(),
  ip_digest text not null,
  browser_digest text not null,
  resubmission_suspected boolean not null default false,
  created_at timestamptz not null default now(),
  unique(poll_id, voter_id),
  unique(poll_id, browser_digest)
);
create index idx_submissions_poll on public.poll_submissions(poll_id);
create index idx_submissions_ip on public.poll_submissions(ip_digest);
create index idx_submissions_browser on public.poll_submissions(browser_digest);
create index idx_submissions_submitted on public.poll_submissions(submitted_at);

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.poll_submissions(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  rating_value int check (rating_value is null or (rating_value between 1 and 5)),
  text_value text check (text_value is null or char_length(text_value) <= 500),
  created_at timestamptz not null default now(),
  unique(submission_id, question_id)
);
create index idx_responses_submission on public.responses(submission_id);
create index idx_responses_question on public.responses(question_id);

create table public.response_choices (
  response_id uuid not null references public.responses(id) on delete cascade,
  option_id uuid not null references public.question_options(id) on delete restrict,
  other_text text check (other_text is null or char_length(other_text) <= 200),
  primary key (response_id, option_id)
);

create table public.open_text_themes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table public.response_theme_assignments (
  response_id uuid not null references public.responses(id) on delete cascade,
  theme_id uuid not null references public.open_text_themes(id) on delete restrict,
  assigned_by uuid,
  assigned_at timestamptz not null default now(),
  primary key (response_id, theme_id)
);

create table public.deletion_requests (
  id uuid primary key default gen_random_uuid(),
  voter_id uuid not null references public.voters(id) on delete restrict,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending','processed','rejected')),
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  processed_by uuid
);
create index idx_deletion_status on public.deletion_requests(status);

create table public.security_events (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid references public.polls(id) on delete set null,
  event_type text not null,
  ip_digest text,
  browser_digest text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index idx_security_created on public.security_events(created_at);
create index idx_security_poll on public.security_events(poll_id);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_settings_updated on public.app_settings;
create trigger trg_settings_updated before update on public.app_settings
  for each row execute function public.set_updated_at();

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid,
  action text not null,
  entity text not null,
  entity_id text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index idx_audit_created on public.audit_log(created_at);
create index idx_audit_entity on public.audit_log(entity, entity_id);

-- Prevent app-role UPDATE/DELETE on audit_log (append-only).
create or replace function public.prevent_audit_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'audit_log is append-only';
  return null;
end $$;
drop trigger if exists trg_audit_no_update on public.audit_log;
create trigger trg_audit_no_update before update or delete on public.audit_log
  for each row execute function public.prevent_audit_mutation();

-- ============ RLS ============
alter table public.consent_versions enable row level security;
alter table public.voters enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.polls enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.poll_submissions enable row level security;
alter table public.responses enable row level security;
alter table public.response_choices enable row level security;
alter table public.open_text_themes enable row level security;
alter table public.response_theme_assignments enable row level security;
alter table public.deletion_requests enable row level security;
alter table public.security_events enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_log enable row level security;

-- Public (anon + authenticated) read: only published content surfaces.
-- No anon/authenticated direct access to voters, submissions, responses,
-- security_events, audit_log, deletion_requests, staff_profiles (except own).

create policy "public read live/closed polls"
  on public.polls for select to anon, authenticated
  using (status in ('live','closed'));

create policy "public read questions of visible polls"
  on public.questions for select to anon, authenticated
  using (exists (
    select 1 from public.polls p where p.id = questions.poll_id and p.status in ('live','closed')
  ));

create policy "public read options of visible polls"
  on public.question_options for select to anon, authenticated
  using (exists (
    select 1 from public.questions q
    join public.polls p on p.id = q.poll_id
    where q.id = question_options.question_id and p.status in ('live','closed')
  ));

create policy "public read active consent"
  on public.consent_versions for select to anon, authenticated
  using (true);

create policy "public read themes"
  on public.open_text_themes for select to anon, authenticated
  using (true);

-- Staff can read their own profile (authorization checked server-side too).
create policy "staff read own profile"
  on public.staff_profiles for select to authenticated
  using (auth.uid() = user_id);

-- No other client-side policies: everything else is service-role only
-- via server routes/actions (tightly controlled server functions).

-- ============ safe aggregate views (no identity/security columns) ============
-- These views structurally exclude voter ids, names, digests, timestamps.

create or replace view public.v_poll_accepted_counts as
select poll_id, count(*)::bigint as accepted_count
from public.poll_submissions
group by poll_id;

create or replace view public.v_choice_counts as
select
  r.question_id,
  rc.option_id,
  count(*)::bigint as n
from public.response_choices rc
join public.responses r on r.id = rc.response_id
group by r.question_id, rc.option_id;

create or replace view public.v_rating_counts as
select question_id, rating_value, count(*)::bigint as n
from public.responses
where rating_value is not null
group by question_id, rating_value;

-- ============ default settings + consent seed ============
insert into public.app_settings(key, value) values
  ('small_cell_threshold', '10'),
  ('rate_limit_max_per_hour', '10'),
  ('rate_limit_window_minutes', '60'),
  ('alert_vote_count', '50'),
  ('alert_window_minutes', '10'),
  ('retention_months', '24'),
  ('methodology_text', '"These results come from an online, self-selected group of participants. They are not necessarily representative of the Nairobi population and should not be interpreted as a scientific opinion poll."')
on conflict (key) do nothing;

insert into public.consent_versions(version, text, is_active) values
('v1', 'OFFICIAL CONSENT NOTICE — Sauti Mtaani Nairobi. Controller: Office of the Nairobi Woman Representative, Hon. Esther Passaris (NGAAF Patron, Nairobi County). We collect: your ward, age band, gender, optional first name, your poll answers, consent version and time. To limit repeat submissions we process a one-way salted network digest and a coarse browser signal (browser family, screen size class, timezone, language); we never store raw network addresses or detailed device fingerprints. Purpose: understand resident priorities and improve programmes and services. Participation is voluntary and has no effect on eligibility for bursaries, NGAAF programmes, government assistance, public services, opportunities, or benefits. Default retention is 24 months. You may request deletion at any time via Delete My Data. Contact the Controller via the details in the footer.', true)
on conflict (version) do nothing;

insert into public.open_text_themes(slug, display_name) values
  ('bursary-delay','Bursary delays'),
  ('water','Water'),
  ('roads','Roads & drainage'),
  ('healthcare','Healthcare'),
  ('jobs','Jobs & economy'),
  ('praise','Praise / satisfaction'),
  ('office-response','Office responsiveness')
on conflict (slug) do nothing;
