-- Sauti Mtaani Nairobi — migration 008: office-requested ballot order for the
-- 2027 ranking poll.
--
-- Ballot order requested by the office: Passaris, Nguthu, Omanga, Nyamu,
-- Mutinda, Matara, Asige. Candidate UUIDs are NOT touched — only
-- `display_order` — because response_choices holds them as a foreign key and
-- existing votes must keep counting. Display order only: the leaderboard still
-- ranks by live vote count (ties keep this ballot order).
--
-- Two-phase update: unique(question_id, display_order) is not deferrable, so
-- the old 0..6 values are moved clear of the target range first, then assigned
-- to their final values. Any unknown label falls back to its original value.
-- Safe to run repeatedly (idempotent): already-correct rows resolve to themselves.

update public.question_options
   set display_order = display_order + 100
 where question_id = 'e0000000-0000-4000-8000-000000000001';

update public.question_options
   set display_order = case label
     when 'Esther Passaris — ODM' then 0
     when 'Faith Nguthu — UDA' then 1
     when 'Millicent Omanga — DCP' then 2
     when 'Karen Nyamu — UDA' then 3
     when 'Tabitha Mutinda — Wiper' then 4
     when 'Chibeka Matara — KANU' then 5
     when 'Crystal Asige — Linda Mwananchi' then 6
     else display_order - 100
   end
 where question_id = 'e0000000-0000-4000-8000-000000000001';
