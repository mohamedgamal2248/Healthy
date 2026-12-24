-- Payment diagnostics, Simplified Chinese, and reminders that slow down for people who are away.
-- Additive and safe to run twice.

-- 1) Language: Simplified Chinese, plus when the person picked a language themselves (null = never chose, the app may guess).
alter table hl_profiles drop constraint if exists hl_profiles_language_check;
alter table hl_profiles add constraint hl_profiles_language_check check (language in ('ar', 'en', 'zh'));
alter table hl_profiles add column if not exists language_set_at timestamptz;

-- 2) Why a payment did not finish: one short row per problem, server access only, removed with the profile and after 90 days.
create table if not exists hl_payment_events (
  id bigint generated always as identity primary key,
  username text not null references hl_profiles(username) on delete cascade,
  purchase_id uuid,
  item_key text,
  stage text not null,
  message text,
  platform text,
  created_at timestamptz not null default now()
);
create index if not exists hl_payment_events_created_idx on hl_payment_events (created_at desc);
create index if not exists hl_payment_events_user_idx on hl_payment_events (username);
alter table hl_payment_events enable row level security;
revoke all on table hl_payment_events from public, anon, authenticated;
grant select, insert, delete on table hl_payment_events to service_role;

-- 3) Daily reminders by how long the person has been away (idle = days since the last visit):
--    0-3 days: every day (up to 14 for people who picked their own reminder hour); then once a week; after 28 days: none.
create or replace function hl_reminder_due(p_idle int, p_chose boolean) returns boolean language sql immutable set search_path = public as $$
  select case when p_idle <= (case when p_chose then 14 else 3 end) then true
              when p_idle <= 28 then p_idle % 7 = 0
              else false end
$$;

drop function if exists hl_claim_reminders(int);
create function hl_claim_reminders(p_limit int)
returns table (username text, pi_uid text, language text, timezone text, current_streak int, last_completed_date date, local_date date, notify_pi boolean, language_set_at timestamptz, idle int)
language plpgsql set search_path = public as $$
begin
  return query
  with due as (
    select p.username as u, hl_local_now(p.timezone)::date as ld,
      greatest(0, hl_local_now(p.timezone)::date - (coalesce(p.last_seen_at, p.created_at) at time zone 'UTC')::date) as away
    from hl_profiles p
    left join hl_streaks s on s.username = p.username
    where p.deleted_at is null
      and extract(hour from hl_local_now(p.timezone)) = p.reminder_hour
      and p.last_reminded_on is distinct from hl_local_now(p.timezone)::date
      and s.last_completed_date is distinct from hl_local_now(p.timezone)::date
      and hl_reminder_due(greatest(0, hl_local_now(p.timezone)::date - (coalesce(p.last_seen_at, p.created_at) at time zone 'UTC')::date), p.reminder_set_at is not null)
    order by p.username
    limit p_limit
    for update of p skip locked
  ), marked as (
    update hl_profiles p set last_reminded_on = due.ld from due where p.username = due.u
    returning p.username as mu
  )
  select p.username, p.pi_uid, p.language, p.timezone, coalesce(s.current_streak, 0), s.last_completed_date, d.ld, p.notify_pi, p.language_set_at, d.away
  from marked m
  join due d on d.u = m.mu
  join hl_profiles p on p.username = m.mu
  left join hl_streaks s on s.username = p.username;
end $$;
revoke all on function hl_claim_reminders(int), hl_reminder_due(int, boolean) from public, anon, authenticated;
grant execute on function hl_claim_reminders(int), hl_reminder_due(int, boolean) to service_role;
