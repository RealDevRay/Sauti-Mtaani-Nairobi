-- Sauti Mtaani Nairobi — migration 006: explicit NGAAF flag on polls.
--
-- lib/polls.ts previously derived "is this an NGAAF poll" from the poll UUID
-- prefix (id starts with '3333'), so any NGAAF poll staff created later was
-- never badged or reported as NGAAF. This adds a real boolean; the code keeps
-- the UUID-prefix fallback for rows predating this migration.

alter table public.polls
  add column if not exists is_ngaaf boolean not null default false;

-- Backfill the seed NGAAF poll.
update public.polls set is_ngaaf = true
where id = '33333333-3333-4333-8333-333333333333';

-- Staff-tier suppression threshold for internal briefings/exports.
-- Public surfaces default to small_cell_threshold (10); staff-only reports use
-- this lower tier (5) so vital briefings still generate during pilots.
-- Both are clamped to [3, 50] in code; see lib/threshold.ts.
insert into public.app_settings(key, value) values
  ('staff_small_cell_threshold', '5')
on conflict (key) do nothing;
