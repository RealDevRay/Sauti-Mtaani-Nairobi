-- Deterministic seed: 5 polls (A–E). Run after 001_init.sql.
-- Fixed UUIDs keep tests and docs stable.

-- Polls
insert into public.polls(id, title, description, intro, status, is_perennial) values
('55555555-5555-4555-8555-555555555555',
 'Nairobi Woman Representative 2027 Survey',
 'Who should represent Nairobi as Woman Representative? Pick your preferred candidate.',
 'A live ranking poll of declared and potential contenders for the Nairobi Woman Representative seat. One submission per browser per poll. Results update live as residents vote.', 'live', false),
('11111111-1111-4111-8111-111111111111',
 'How is Hon. Esther Passaris performing?',
 'Rate the Nairobi Woman Representative and name the priority area that matters most to you.',
 '', 'live', false),
('22222222-2222-4222-8222-222222222222',
 'Satisfaction check: responsiveness & accessibility',
 'Tell us how easy it is to reach the Woman Representative''s office and whether it listens to residents.',
 '', 'live', false),
('33333333-3333-4333-8333-333333333333',
 'NGAAF programmes & funds: what do you know, what do you need?',
 'Awareness and experience of NGAAF-supported programmes in Nairobi County.',
 'Hon. Esther Passaris is the NGAAF Patron for Nairobi County. This poll asks Nairobi residents about their awareness and experience of NGAAF-supported programmes and the kinds of support residents believe should be prioritised.',
 'live', false),
('44444444-4444-4444-8444-444444444444',
 'What should Nairobi prioritise?',
 'Pick the most urgent issues in your ward. This poll stays open all year.',
 'Many of these issues are county-government services this office advocates for rather than delivers directly — your answers guide advocacy and NGAAF priorities.', 'live', true),
('66666666-6666-4666-8666-666666666666',
 'NGAAF Economic Empowerment: What Works Best for Nairobi Groups?',
 'Tell the Office what form of group support creates sustainable jobs and micro-enterprises.',
 'NGAAF Nairobi County provides equipment toolkits and seed grants to registered women, youth, and PWD groups. Your feedback directly guides upcoming procurement and allocation.', 'live', false),
('77777777-7777-4777-8777-777777777777',
 'Menstrual Hygiene & Sanitary Towel Supply in Nairobi Schools',
 'Are free government sanitary towels reaching girls in your ward''s public schools consistently?',
 'Ending period poverty and keeping girls in school is a core priority of the Nairobi Woman Representative. Tell us how the distribution is performing in your community.', 'live', false),
('88888888-8888-4888-8888-888888888888',
 'Tackling GBV in Nairobi: Where Should NGAAF Resources Go?',
 'Guide how affirmative action resources are used to protect survivors and combat sexual & gender-based violence.',
 'Nairobi faces severe challenges with gender-based violence. The Office allocates affirmative action funds for rescue, safe spaces, and survivor support. Have your say on the most critical needs.', 'live', false),
('99999999-9999-4999-8999-999999999999',
 'National Assembly Priorities: What Should the Nairobi Woman Rep Champion?',
 'Pick the legislative and policy battles you want Hon. Esther Passaris to fight for in Parliament.',
 'Beyond local county funds, the Nairobi Woman Representative sits in the National Assembly to debate bills, allocate national budgets, and represent Nairobi''s 4.4 million residents.', 'live', false)
on conflict (id) do nothing;

-- ===== POLL A questions =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, allow_other, max_choices) values
('a0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'emoji_scale', 'Overall, how would you rate Hon. Esther Passaris''s performance as your Nairobi Woman Representative?', true, 0, false, null),
('a0000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'multi_choice', 'Which of her priority areas matters most to you?', true, 1, false, 2),
('a0000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'open_text', 'In your own words, what is the ONE thing she should focus on or improve in the next year?', false, 2, false, null)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('a0000000-0000-4000-8000-000000001001', 'a0000000-0000-4000-8000-000000000002', 'Bursaries & education support', 0),
('a0000000-0000-4000-8000-000000001002', 'a0000000-0000-4000-8000-000000000002', 'Economic empowerment programmes', 1),
('a0000000-0000-4000-8000-000000001003', 'a0000000-0000-4000-8000-000000000002', 'Women & youth opportunities', 2),
('a0000000-0000-4000-8000-000000001004', 'a0000000-0000-4000-8000-000000000002', 'Healthcare access', 3),
('a0000000-0000-4000-8000-000000001005', 'a0000000-0000-4000-8000-000000000002', 'Advocacy & representation', 4),
('a0000000-0000-4000-8000-000000001006', 'a0000000-0000-4000-8000-000000000002', 'Other', 5)
on conflict (id) do nothing;

-- ===== POLL B questions =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, allow_other) values
('b0000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'star_rating', 'How satisfied are you with how easy it is to reach or get a response from the Woman Representative''s office?', true, 0, false),
('b0000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'single_choice', 'If you or someone you know has ever approached the office for help, what happened?', true, 1, false),
('b0000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'emoji_scale', 'How satisfied are you that the office listens to ordinary residents like you?', true, 2, false)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('b0000000-0000-4000-8000-000000001001', 'b0000000-0000-4000-8000-000000000002', 'Got help quickly', 0),
('b0000000-0000-4000-8000-000000001002', 'b0000000-0000-4000-8000-000000000002', 'Got help after following up', 1),
('b0000000-0000-4000-8000-000000001003', 'b0000000-0000-4000-8000-000000000002', 'Still waiting', 2),
('b0000000-0000-4000-8000-000000001004', 'b0000000-0000-4000-8000-000000000002', 'Never got help', 3),
('b0000000-0000-4000-8000-000000001005', 'b0000000-0000-4000-8000-000000000002', 'Never approached the office', 4)
on conflict (id) do nothing;

-- ===== POLL C questions =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, allow_other) values
('c0000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'single_choice', 'Before today, had you heard of NGAAF?', true, 0, false),
('c0000000-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'multi_choice', 'Which NGAAF-supported programmes have you heard of or benefited from?', true, 1, false),
('c0000000-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', 'single_choice', 'Have you or your family ever applied for an NGAAF opportunity?', true, 2, false),
('c0000000-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333333', 'open_text', 'What support should NGAAF prioritise for Nairobi residents next year?', false, 3, false)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('c0000000-0000-4000-8000-000000001001', 'c0000000-0000-4000-8000-000000000001', 'Yes', 0),
('c0000000-0000-4000-8000-000000001002', 'c0000000-0000-4000-8000-000000000001', 'No', 1),
('c0000000-0000-4000-8000-000000001003', 'c0000000-0000-4000-8000-000000000001', 'Vaguely', 2),
('c0000000-0000-4000-8000-000000001011', 'c0000000-0000-4000-8000-000000000002', 'Bursaries', 0),
('c0000000-0000-4000-8000-000000001012', 'c0000000-0000-4000-8000-000000000002', 'Women empowerment groups', 1),
('c0000000-0000-4000-8000-000000001013', 'c0000000-0000-4000-8000-000000000002', 'Youth enterprise support', 2),
('c0000000-0000-4000-8000-000000001014', 'c0000000-0000-4000-8000-000000000002', 'PWD support programmes', 3),
('c0000000-0000-4000-8000-000000001015', 'c0000000-0000-4000-8000-000000000002', 'None of these', 4),
('c0000000-0000-4000-8000-000000001021', 'c0000000-0000-4000-8000-000000000003', 'Yes, received support', 0),
('c0000000-0000-4000-8000-000000001022', 'c0000000-0000-4000-8000-000000000003', 'Yes, still waiting', 1),
('c0000000-0000-4000-8000-000000001023', 'c0000000-0000-4000-8000-000000000003', 'Applied and was unsuccessful', 2),
('c0000000-0000-4000-8000-000000001024', 'c0000000-0000-4000-8000-000000000003', 'Never applied', 3),
('c0000000-0000-4000-8000-000000001025', 'c0000000-0000-4000-8000-000000000003', 'Didn''t know how to apply', 4)
on conflict (id) do nothing;

-- ===== POLL E: Nairobi Woman Representative 2027 Survey (live ranking) =====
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

-- ===== POLL D questions =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, max_choices, allow_other) values
('d0000000-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', 'multi_choice', 'Pick the 3 most urgent issues in YOUR ward:', true, 0, 3, false),
('d0000000-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'emoji_scale', 'Overall, are things in your ward heading in the right direction?', true, 1, null, false)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('d0000000-0000-4000-8000-000000001001', 'd0000000-0000-4000-8000-000000000001', 'Water', 0),
('d0000000-0000-4000-8000-000000001002', 'd0000000-0000-4000-8000-000000000001', 'Roads & drainage', 1),
('d0000000-0000-4000-8000-000000001003', 'd0000000-0000-4000-8000-000000000001', 'Jobs & economy', 2),
('d0000000-0000-4000-8000-000000001004', 'd0000000-0000-4000-8000-000000000001', 'Healthcare', 3),
('d0000000-0000-4000-8000-000000001005', 'd0000000-0000-4000-8000-000000000001', 'Education & bursaries', 4),
('d0000000-0000-4000-8000-000000001006', 'd0000000-0000-4000-8000-000000000001', 'Security', 5),
('d0000000-0000-4000-8000-000000001007', 'd0000000-0000-4000-8000-000000000001', 'Sanitation', 6),
('d0000000-0000-4000-8000-000000001008', 'd0000000-0000-4000-8000-000000000001', 'Cost of living', 7),
('d0000000-0000-4000-8000-000000001009', 'd0000000-0000-4000-8000-000000000001', 'Youth opportunities', 8),
('d0000000-0000-4000-8000-000000001010', 'd0000000-0000-4000-8000-000000000001', 'Other', 9)
on conflict (id) do nothing;

-- ===== POLL 6: NGAAF Economic Empowerment =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, max_choices, allow_other) values
('f0000000-0000-4000-8000-000000000001', '66666666-6666-4666-8666-666666666666', 'single_choice', 'Which form of NGAAF support provides the most long-term benefit to your group?', true, 0, null, false),
('f0000000-0000-4000-8000-000000000002', '66666666-6666-4666-8666-666666666666', 'single_choice', 'What is the biggest hurdle your group faces when applying for NGAAF empowerment?', true, 1, null, false)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('f0000000-0000-4000-8000-000000001001', 'f0000000-0000-4000-8000-000000000001', 'Commercial equipment & toolkits (catering, sewing, salon, car wash)', 0),
('f0000000-0000-4000-8000-000000001002', 'f0000000-0000-4000-8000-000000000001', 'Direct cash seed capital & table-banking top-up', 1),
('f0000000-0000-4000-8000-000000001003', 'f0000000-0000-4000-8000-000000000001', 'Digital skills, financial literacy & tendering training (AGPO)', 2),
('f0000000-0000-4000-8000-000000001004', 'f0000000-0000-4000-8000-000000000001', 'Business incubation & cooperative value-addition spaces', 3),
('f0000000-0000-4000-8000-000000002001', 'f0000000-0000-4000-8000-000000000002', 'Group registration & bank account requirements', 0),
('f0000000-0000-4000-8000-000000002002', 'f0000000-0000-4000-8000-000000000002', 'Lack of information on when application windows open', 1),
('f0000000-0000-4000-8000-000000002003', 'f0000000-0000-4000-8000-000000000002', 'Complex paperwork & proposal writing', 2),
('f0000000-0000-4000-8000-000000002004', 'f0000000-0000-4000-8000-000000000002', 'Delays in disbursement', 3)
on conflict (id) do nothing;

-- ===== POLL 7: Sanitary Towels in Nairobi Schools =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, max_choices, allow_other) values
('70000000-0000-4000-8000-000000000001', '77777777-7777-4777-8777-777777777777', 'single_choice', 'How consistently do girls in your ward''s public schools receive free government/NGAAF sanitary towels?', true, 0, null, false),
('70000000-0000-4000-8000-000000000002', '77777777-7777-4777-8777-777777777777', 'multi_choice', 'What should the Office prioritise to improve girls'' dignity and school retention?', true, 1, 2, false)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('70000000-0000-4000-8000-000000001001', '70000000-0000-4000-8000-000000000001', 'Received regularly throughout each term', 0),
('70000000-0000-4000-8000-000000001002', '70000000-0000-4000-8000-000000000001', 'Received occasionally, but runs out quickly', 1),
('70000000-0000-4000-8000-000000001003', '70000000-0000-4000-8000-000000000001', 'Rarely or never received', 2),
('70000000-0000-4000-8000-000000001004', '70000000-0000-4000-8000-000000000001', 'Not sure / no school-going girls in household', 3),
('70000000-0000-4000-8000-000000002001', '70000000-0000-4000-8000-000000000002', 'Guaranteed monthly pad supplies in every public school', 0),
('70000000-0000-4000-8000-000000002002', '70000000-0000-4000-8000-000000000002', 'Washrooms and water/sanitation (WASH) upgrades in schools', 1),
('70000000-0000-4000-8000-000000002003', '70000000-0000-4000-8000-000000000002', 'Reusable, eco-friendly menstrual kit distribution', 2),
('70000000-0000-4000-8000-000000002004', '70000000-0000-4000-8000-000000000002', 'Menstrual hygiene education for both girls and boys', 3)
on conflict (id) do nothing;

-- ===== POLL 8: Tackling GBV in Nairobi =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, max_choices, allow_other) values
('80000000-0000-4000-8000-000000000001', '88888888-8888-4888-8888-888888888888', 'single_choice', 'What is the most critical missing support service for GBV survivors in your sub-county?', true, 0, null, false),
('80000000-0000-4000-8000-000000000002', '88888888-8888-4888-8888-888888888888', 'star_rating', 'How confident are you that a GBV survivor in your neighborhood can get swift, confidential justice?', true, 1, null, false)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('80000000-0000-4000-8000-000000001001', '80000000-0000-4000-8000-000000000001', 'Safe rescue shelters & emergency havens', 0),
('80000000-0000-4000-8000-000000001002', '80000000-0000-4000-8000-000000000001', 'Free legal representation & police desk follow-up', 1),
('80000000-0000-4000-8000-000000001003', '80000000-0000-4000-8000-000000000001', 'Trauma counseling & mental health rehabilitation', 2),
('80000000-0000-4000-8000-000000001004', '80000000-0000-4000-8000-000000000001', 'Immediate medical treatment & forensic evidence support', 3)
on conflict (id) do nothing;

-- ===== POLL 9: National Assembly Priorities =====
insert into public.questions(id, poll_id, type, prompt, is_required, display_order, max_choices, allow_other) values
('90000000-0000-4000-8000-000000000001', '99999999-9999-4999-8999-999999999999', 'multi_choice', 'Which national policy/legislative fight matters most for Nairobi residents?', true, 0, 2, false),
('90000000-0000-4000-8000-000000000002', '99999999-9999-4999-8999-999999999999', 'open_text', 'What other bill or national issue should the Nairobi Woman Representative champion in Parliament?', false, 1, null, false)
on conflict (id) do nothing;

insert into public.question_options(id, question_id, label, display_order) values
('90000000-0000-4000-8000-000000001001', '90000000-0000-4000-8000-000000000001', 'Increasing NGAAF allocation to match NG-CDF levels', 0),
('90000000-0000-4000-8000-000000001002', '90000000-0000-4000-8000-000000000001', 'Tougher penalties & specialized fast-track courts for GBV/femicide', 1),
('90000000-0000-4000-8000-000000001003', '90000000-0000-4000-8000-000000000001', 'Tax relief & fee protection for Mama Mboga, hawkers & micro-traders', 2),
('90000000-0000-4000-8000-000000001004', '90000000-0000-4000-8000-000000000001', 'Ring-fenced secondary & university scholarships for vulnerable students', 3),
('90000000-0000-4000-8000-000000001005', '90000000-0000-4000-8000-000000000001', 'Subsidized cooking gas & clean energy for informal settlement households', 4)
on conflict (id) do nothing;

-- ===== POLL 10: National Women Representatives Performance 2026 (requires migration 013 scope columns) =====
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
on conflict (id) do nothing;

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

