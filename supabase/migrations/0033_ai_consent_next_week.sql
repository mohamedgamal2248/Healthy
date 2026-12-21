-- 1) AI consent: nobody's data goes to the AI provider before they have read what is sent and agreed.
--    Declared health conditions are a separate, optional switch that is OFF until the person turns it on.
alter table hl_profiles add column if not exists ai_consent_at timestamptz;
alter table hl_profiles add column if not exists ai_share_health boolean not null default false;

-- 2) Next-week offer: one row each time someone completes seven days in a row, with what they answered.
create table if not exists hl_week_offers (
  username text not null references hl_profiles(username) on delete cascade,
  completed_on date not null,
  streak int not null,
  seen_at timestamptz,
  answer text check (answer in ('accepted', 'declined')),
  focus text check (focus in ('water', 'move', 'food')),
  answered_at timestamptz,
  starts_on date,
  created_at timestamptz not null default now(),
  primary key (username, completed_on),
  constraint hl_week_offers_accepted check (answer is distinct from 'accepted' or (focus is not null and starts_on is not null))
);
create index if not exists hl_week_offers_completed_idx on hl_week_offers (completed_on);
alter table hl_week_offers enable row level security;
revoke all on table hl_week_offers from public, anon, authenticated;
grant select, insert, update, delete on table hl_week_offers to service_role;

-- The streak moves from several places (challenge, meal, water, weight), so the offer is created where they all meet.
create or replace function hl_week_offer_on_streak() returns trigger language plpgsql set search_path = public as $$
begin
  if new.current_streak > 0 and new.current_streak % 7 = 0 and new.last_completed_date is not null
     and (tg_op = 'INSERT' or new.current_streak > old.current_streak) then
    insert into hl_week_offers (username, completed_on, streak) values (new.username, new.last_completed_date, new.current_streak)
    on conflict do nothing;
  end if;
  return null;
end $$;
drop trigger if exists hl_week_offer_trg on hl_streaks;
create trigger hl_week_offer_trg after insert or update of current_streak on hl_streaks for each row execute function hl_week_offer_on_streak();

-- People whose streak is running right now and who already passed a full week get the offer for their latest one.
insert into hl_week_offers (username, completed_on, streak)
select username, last_completed_date - (current_streak % 7), current_streak - (current_streak % 7)
from hl_streaks
where current_streak >= 7 and last_completed_date >= current_date - 2
on conflict do nothing;

-- Owner report. "Continued" is an action, not a click: a challenge completed inside the seven days they signed up for.
create or replace function hl_admin_next_week(p_days int default 90) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return (
    with o as (
      select w.*,
        exists (select 1 from hl_user_challenges u where u.username = w.username and u.status = 'completed'
                and u.date between w.starts_on and w.starts_on + 6) as continued,
        exists (select 1 from hl_user_challenges u where u.username = w.username and u.status = 'completed'
                and u.date between w.completed_on + 1 and w.completed_on + 7) as kept_going
      from hl_week_offers w
      where w.completed_on >= current_date - greatest(1, least(p_days, 365))
    )
    select jsonb_build_object(
      'finished', count(*),
      'people', count(distinct username),
      'seen', count(*) filter (where seen_at is not null),
      'accepted', count(*) filter (where answer = 'accepted'),
      'declined', count(*) filter (where answer = 'declined'),
      'started', count(*) filter (where answer = 'accepted' and starts_on <= current_date),
      'continued', count(*) filter (where answer = 'accepted' and continued),
      'others', count(*) filter (where answer is distinct from 'accepted' and completed_on < current_date),
      'others_kept', count(*) filter (where answer is distinct from 'accepted' and kept_going),
      'by_focus', coalesce((select jsonb_agg(to_jsonb(t) order by t.accepted desc) from (
        select focus, count(*) as accepted, count(*) filter (where continued) as continued from o where answer = 'accepted' group by focus) t), '[]'::jsonb)
    ) from o
  );
end $$;
revoke all on function hl_admin_next_week(int), hl_week_offer_on_streak() from public, anon, authenticated;
grant execute on function hl_admin_next_week(int) to service_role;
