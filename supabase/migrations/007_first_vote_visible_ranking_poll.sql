-- Sauti Mtaani Nairobi — migration 007: first-vote-visible tallies + 2027 ranking poll.
--
-- 1. Thresholds to 1 (both tiers): with threshold 1 every real vote is
--    publishable, so live results and the admin dashboard show a tally from
--    the very first submission. Only true zeros read as 0. Raw open text,
--    identity and digests remain unpublished in every tier — see
--    lib/aggregates.ts (API boundary) and lib/exports.ts.
-- 2. Seeds the "Nairobi Woman Representative 2027 Survey" candidate-ranking
--    poll (single_choice, 7 contenders) so it exists in production, not just
--    in the local fallback list.
insert into public.app_settings(key, value) values
  ('small_cell_threshold', '1'),
  ('staff_small_cell_threshold', '1')
on conflict (key) do update set value = excluded.value;

insert into public.polls(id, title, description, intro, status, is_perennial) values
('55555555-5555-4555-8555-555555555555',
 'Nairobi Woman Representative 2027 Survey',
 'Who should represent Nairobi as Woman Representative? Pick your preferred candidate.',
 'A live ranking poll of declared and potential contenders for the Nairobi Woman Representative seat. One submission per browser per poll. Results update live as residents vote.', 'live', false)
on conflict (id) do nothing;

insert into public.questions(id, poll_id, type, prompt, is_required, display_order, allow_other, max_choices) values
('e0000000-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555', 'single_choice', 'If elections were held today, who would you vote for as Nairobi Woman Representative?', true, 0, false, null)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('e0000000-0000-4000-8000-000000001001', 'e0000000-0000-4000-8000-000000000001', 'Esther Passaris — ODM', 0),
('e0000000-0000-4000-8000-000000001003', 'e0000000-0000-4000-8000-000000000001', 'Faith Nguthu — UDA', 1),
('e0000000-0000-4000-8000-000000001004', 'e0000000-0000-4000-8000-000000000001', 'Millicent Omanga — DCP', 2),
('e0000000-0000-4000-8000-000000001006', 'e0000000-0000-4000-8000-000000000001', 'Karen Nyamu — UDA', 3),
('e0000000-0000-4000-8000-000000001007', 'e0000000-0000-4000-8000-000000000001', 'Tabitha Mutinda — Wiper', 4),
('e0000000-0000-4000-8000-000000001002', 'e0000000-0000-4000-8000-000000000001', 'Chibeka Matara — KANU', 5),
('e0000000-0000-4000-8000-000000001005', 'e0000000-0000-4000-8000-000000000001', 'Crystal Asige — Linda Mwananchi', 6)
on conflict (id) do nothing;
