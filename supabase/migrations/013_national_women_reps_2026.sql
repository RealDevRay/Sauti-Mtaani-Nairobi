-- National Women Representatives Performance Poll 2026 — additive schema

-- Poll metadata (backward-compatible nulls on existing polls)
alter table public.polls
  add column if not exists scope text check (scope is null or scope in ('nairobi', 'national')),
  add column if not exists poll_kind text check (poll_kind is null or poll_kind in ('election_preference', 'officeholder_performance', 'general_survey')),
  add column if not exists results_presentation text check (
    results_presentation is null or results_presentation in ('candidate_ranking', 'county_approval', 'charts')
  );

-- National geography on voters (Nairobi ward still required when county_code = '047')
alter table public.voters
  add column if not exists county_code char(3) check (county_code is null or county_code ~ '^[0-9]{3}$');

update public.voters set county_code = '047' where county_code is null;

alter table public.voters alter column ward_slug drop not null;
alter table public.voters alter column ward_name drop not null;
alter table public.voters alter column constituency drop not null;

alter table public.voters drop constraint if exists voters_nairobi_geography_chk;
alter table public.voters add constraint voters_nairobi_geography_chk check (
  (county_code = '047' and ward_slug is not null and ward_name is not null and constituency is not null)
  or (county_code is not null and county_code <> '047')
);

create index if not exists idx_voters_county on public.voters(county_code);

-- Directory
create table if not exists public.counties (
  code char(3) primary key check (code ~ '^[0-9]{3}$'),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.women_representatives (
  id uuid primary key,
  county_code char(3) not null references public.counties(code),
  display_name text not null,
  full_name text not null,
  parliamentary_term text not null default '2022–2027',
  portrait_path text,
  portrait_source_url text,
  image_verification_status text not null default 'pending'
    check (image_verification_status in ('pending', 'approved', 'rejected', 'missing')),
  officeholder_verification_status text not null default 'seed'
    check (officeholder_verification_status in ('seed', 'verified', 'disputed', 'vacant')),
  is_active boolean not null default true,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_wr_one_active_per_county
  on public.women_representatives(county_code) where is_active;

create table if not exists public.women_rep_aliases (
  representative_id uuid not null references public.women_representatives(id) on delete cascade,
  alias text not null,
  primary key (representative_id, alias)
);

-- Submission snapshots (immutable assessment-period geography)
alter table public.poll_submissions
  alter column ward_slug drop not null;

alter table public.poll_submissions
  add column if not exists county_code char(3) check (county_code is null or county_code ~ '^[0-9]{3}$'),
  add column if not exists representative_id uuid references public.women_representatives(id),
  add column if not exists assessment_term text;

create index if not exists idx_submissions_national_county
  on public.poll_submissions(poll_id, county_code) where county_code is not null;

-- National settings (separate from small_cell_threshold)
insert into public.app_settings(key, value)
values ('national_ranking_eligibility_threshold', '100')
on conflict (key) do nothing;

-- RLS: directory read-only public; writes service-role only
alter table public.counties enable row level security;
alter table public.women_representatives enable row level security;
alter table public.women_rep_aliases enable row level security;

drop policy if exists counties_public_read on public.counties;
create policy counties_public_read on public.counties for select using (true);

drop policy if exists wr_public_read on public.women_representatives;
create policy wr_public_read on public.women_representatives for select using (true);

drop policy if exists wr_alias_public_read on public.women_rep_aliases;
create policy wr_alias_public_read on public.women_rep_aliases for select using (true);

-- Grouped option counts for national performance poll (service role / server only)
create or replace function public.national_performance_option_counts(p_poll_id uuid)
returns table (county_code char(3), option_id uuid, cnt bigint)
language sql stable security definer set search_path = public as $$
  select ps.county_code, rc.option_id, count(*)::bigint as cnt
  from poll_submissions ps
  join responses r on r.submission_id = ps.id
  join response_choices rc on rc.response_id = r.id
  where ps.poll_id = p_poll_id and ps.county_code is not null
  group by ps.county_code, rc.option_id;
$$;

revoke all on function public.national_performance_option_counts(uuid) from public;
grant execute on function public.national_performance_option_counts(uuid) to service_role;

create or replace function public.national_submission_counts_by_county(p_poll_id uuid)
returns table (county_code char(3), cnt bigint)
language sql stable security definer set search_path = public as $$
  select county_code, count(*)::bigint as cnt
  from poll_submissions
  where poll_id = p_poll_id and county_code is not null
  group by county_code;
$$;

revoke all on function public.national_submission_counts_by_county(uuid) from public;
grant execute on function public.national_submission_counts_by_county(uuid) to service_role;

-- National performance poll (stable UUIDs — keep in sync with lib/national-constants.ts)
insert into public.polls (id, title, description, intro, status, is_perennial, scope, poll_kind, results_presentation)
values (
  'a1111111-1111-4111-8111-111111111101',
  'Women Representatives Performance Rankings 2026',
  'Rate your county Woman Representative''s overall performance during the 2022–2026 assessment period.',
  'This is a voluntary public opinion poll. Your rating is separate from the documented achievements dashboard.',
  'live',
  false,
  'national',
  'officeholder_performance',
  'county_approval'
)
on conflict (id) do update set
  scope = excluded.scope,
  poll_kind = excluded.poll_kind,
  results_presentation = excluded.results_presentation;

insert into public.questions (id, poll_id, type, prompt, is_required, display_order, max_choices, allow_other)
values (
  'a1111111-1111-4111-8111-111111111201',
  'a1111111-1111-4111-8111-111111111101',
  'single_choice',
  'How would you rate the overall performance of your county Woman Representative during the 2022–2026 assessment period?',
  true,
  0,
  null,
  false
)
on conflict (id) do nothing;

insert into public.question_options (id, question_id, label, display_order) values
  ('a1111111-1111-4111-8111-111111112101', 'a1111111-1111-4111-8111-111111111201', 'Excellent', 0),
  ('a1111111-1111-4111-8111-111111112102', 'a1111111-1111-4111-8111-111111111201', 'Good', 1),
  ('a1111111-1111-4111-8111-111111112103', 'a1111111-1111-4111-8111-111111111201', 'Fair', 2),
  ('a1111111-1111-4111-8111-111111112104', 'a1111111-1111-4111-8111-111111111201', 'Poor', 3),
  ('a1111111-1111-4111-8111-111111112105', 'a1111111-1111-4111-8111-111111111201', 'Very poor', 4),
  ('a1111111-1111-4111-8111-111111112106', 'a1111111-1111-4111-8111-111111111201', 'Insufficient information', 5)
on conflict (id) do nothing;
