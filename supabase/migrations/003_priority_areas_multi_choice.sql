-- Sauti Mtaani Nairobi — migration 003: allow up to 2 priority areas
--
-- Poll A's "Which of her priority areas matters most to you?" question was
-- single_choice (exactly one answer). Residents often care about more than
-- one priority area, so this widens it to multi_choice with a max of 2 —
-- still bounded, so results stay easy to read, but no longer forces an
-- artificial single pick. Existing accepted answers are untouched; this only
-- changes what NEW submissions are allowed to send (lib/submission.ts already
-- enforces max_choices generically for multi_choice questions).

update public.questions
set type = 'multi_choice', max_choices = 2
where id = 'a0000000-0000-4000-8000-000000000002'
  and type = 'single_choice';
