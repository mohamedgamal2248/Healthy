-- Regional menus: every meal belongs to a region pack, and a user can pick (or leave automatic) the menu used for their plan.
alter table hl_meals add column if not exists region text not null default 'egypt';
alter table hl_profiles add column if not exists menu_region text;

update hl_meals set region = case origin_en
  when 'Korea' then 'east_asia' when 'Japan' then 'east_asia' when 'China' then 'east_asia' when 'Hong Kong' then 'east_asia' when 'Taiwan' then 'east_asia'
  when 'USA' then 'usa' when 'India' then 'india'
  when 'Thailand' then 'sea' when 'Vietnam' then 'sea' when 'Indonesia' then 'sea' when 'Malaysia' then 'sea' when 'Singapore' then 'sea'
  else 'world' end
where cuisine = 'international';

create index if not exists hl_meals_region on hl_meals (region, meal_type, active);
