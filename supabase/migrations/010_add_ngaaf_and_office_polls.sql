-- Migration 010: Add 4 high-impact NGAAF and Nairobi Woman Rep parliamentary polls
-- (Auto-provisioned by lib/polls.ts on first request, but recorded here for audit and local CLI seeds)

insert into public.polls(id, title, description, intro, status, is_perennial) values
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

-- Poll 6 Questions & Options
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

-- Poll 7 Questions & Options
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

-- Poll 8 Questions & Options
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

-- Poll 9 Questions & Options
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
