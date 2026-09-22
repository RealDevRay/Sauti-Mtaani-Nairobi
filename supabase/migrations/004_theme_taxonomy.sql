-- Stage 2: expand open-text theme taxonomy to cover the office mandate gaps
-- (see poll-content-review.md §5). Data-only change, no schema change.
-- The AI classifier reads the taxonomy from the DB per call, so new themes
-- are picked up automatically with no code change.
insert into public.open_text_themes(slug, display_name) values
  ('gbv','GBV support & awareness'),
  ('pwd-access','PWD access & support'),
  ('elderly-welfare','Elderly welfare'),
  ('child-welfare','Vulnerable children'),
  ('skills-training','Skills training (incl. INEET)'),
  ('business-support','Business & value-addition support'),
  ('group-grants','Group / chama grants'),
  ('table-banking','Table banking'),
  ('uwezo-fund','Uwezo Fund'),
  ('dignity-packs','Sanitary towels / dignity packs'),
  ('education-quality','Education quality'),
  ('security','Security'),
  ('cost-of-living','Cost of living'),
  ('fairness-access','Fairness / access to help')
on conflict (slug) do nothing;
