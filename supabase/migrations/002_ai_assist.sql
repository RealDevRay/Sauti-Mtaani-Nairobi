-- Sauti Mtaani Nairobi — migration 002: optional AI assist (Groq)
-- Additive and safe to apply on top of 001_init.sql. The platform works fully
-- without these tables; the AI routes degrade to manual staff tagging if either
-- the tables or GROQ_API_KEY are absent.
--
-- Privacy: these tables hold NO voter identity, NO digests and NO raw network
-- data. They store either a model name + suggested theme slugs for a response,
-- or an advisory moderation verdict for that response.
--
-- RLS is enabled with NO policies: service-role (server route) access only,
-- exactly like voters / poll_submissions / security_events / audit_log.

create table if not exists public.ai_suggestions (
  response_id uuid primary key references public.responses(id) on delete cascade,
  model text not null,
  -- [{"slug":"water","displayName":"Water","confidence":0.82}]
  suggestions jsonb not null default '[]'::jsonb,
  -- true when obvious contact details were locally scrubbed before the outbound call
  scrubbed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_suggestions_created on public.ai_suggestions(created_at);

create table if not exists public.moderation_flags (
  response_id uuid primary key references public.responses(id) on delete cascade,
  flagged boolean not null default false,
  categories text[] not null default '{}',
  source text not null default 'heuristic' check (source in ('heuristic','model','heuristic+model')),
  model text,
  -- Staff disposition of the advisory flag (never changes public visibility).
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_decision text check (review_decision is null or review_decision in ('dismissed','actioned')),
  created_at timestamptz not null default now()
);
create index if not exists idx_moderation_flags_flagged on public.moderation_flags(flagged, created_at desc);

alter table public.ai_suggestions enable row level security;
alter table public.moderation_flags enable row level security;

-- No anon/authenticated policies on purpose: staff reach these through
-- service-role server routes only, so a leaked anon key cannot read them.

insert into public.app_settings(key, value) values
  ('ai_assist_enabled', 'true'),
  ('ai_daily_call_budget', '200')
on conflict (key) do nothing;
