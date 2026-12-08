-- Publish county approval % from the first substantive rating (early live results).
update public.app_settings
set value = '1'
where key = 'national_ranking_eligibility_threshold';

insert into public.app_settings(key, value)
values ('national_ranking_eligibility_threshold', '1')
on conflict (key) do update set value = excluded.value;