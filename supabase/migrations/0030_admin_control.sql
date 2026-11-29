-- Admin control and insight: kill switches, A/B experiments, and the numbers behind the owner dashboards.

-- ---------------------------------------------------------------- flags (kill switches, maintenance message)
create table if not exists hl_flags (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table hl_flags enable row level security;
revoke all on hl_flags from anon, authenticated;

-- ---------------------------------------------------------------- experiments
create table if not exists hl_experiments (
  key text primary key,
  title_ar text not null,
  title_en text not null,
  enabled boolean not null default false,
  test_pct int not null default 50 check (test_pct between 0 and 100),
  created_at timestamptz not null default now()
);
create table if not exists hl_experiment_assign (
  exp_key text not null references hl_experiments(key) on delete cascade,
  username text not null references hl_profiles(username) on delete cascade,
  variant text not null check (variant in ('control', 'test')),
  assigned_at timestamptz not null default now(),
  primary key (exp_key, username)
);
create index if not exists hl_experiment_assign_user on hl_experiment_assign (username);
alter table hl_experiments enable row level security;
alter table hl_experiment_assign enable row level security;
revoke all on hl_experiments, hl_experiment_assign from anon, authenticated;
insert into hl_experiments (key, title_ar, title_en) values
  ('surprise_card', 'مفاجأة اليوم في صفحة اليوم', 'Today''s surprise card'),
  ('risk_nudge', 'إشعار السلسلة في خطر (٨ مساءً)', 'Evening streak nudge')
on conflict (key) do nothing;

-- ---------------------------------------------------------------- today at a glance
create or replace function hl_admin_today() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_cron jsonb := null;
begin
  if to_regclass('cron.job_run_details') is not null then
    execute $q$select to_jsonb(x) from (select d.status, d.start_time from cron.job_run_details d join cron.job j on j.jobid = d.jobid where j.jobname = 'hl-reminders-hourly' order by d.start_time desc limit 1) x$q$ into v_cron;
  end if;
  return jsonb_build_object(
    'new24', (select count(*) from hl_profiles where created_at > now() - interval '24 hours'),
    'new_prev', (select count(*) from hl_profiles where created_at > now() - interval '48 hours' and created_at <= now() - interval '24 hours'),
    'active24', (select count(distinct username) from hl_user_days where first_seen > now() - interval '24 hours'),
    'active_prev', (select count(distinct username) from hl_user_days where first_seen > now() - interval '48 hours' and first_seen <= now() - interval '24 hours'),
    'd1_elig', (select count(*) from hl_profiles where deleted_at is null and created_at between now() - interval '8 days' and now() - interval '1 day'),
    'd1_back', (select count(*) from hl_profiles p where p.deleted_at is null and p.created_at between now() - interval '8 days' and now() - interval '1 day'
        and exists (select 1 from hl_user_days d where d.username = p.username and d.day >= (p.created_at at time zone 'UTC')::date + 1)),
    'req24', (select coalesce(sum(n), 0) from hl_api_stats where hour > now() - interval '24 hours'),
    'e5xx24', (select coalesce(sum(e5xx), 0) from hl_api_stats where hour > now() - interval '24 hours'),
    'e5xx_prev', (select coalesce(sum(e5xx), 0) from hl_api_stats where hour > now() - interval '48 hours' and hour <= now() - interval '24 hours'),
    'slow24', (select coalesce(sum(slow), 0) from hl_api_stats where hour > now() - interval '24 hours'),
    'ai_n24', (select count(*) from hl_ai_requests where created_at > now() - interval '24 hours'),
    'ai_cost24', (select coalesce(sum(est_cost_usd), 0) from hl_ai_requests where created_at > now() - interval '24 hours'),
    'ai_cost_prev', (select coalesce(sum(est_cost_usd), 0) from hl_ai_requests where created_at > now() - interval '48 hours' and created_at <= now() - interval '24 hours'),
    'ai_refused24', (select count(*) from hl_ai_requests where created_at > now() - interval '24 hours' and status = 'refunded' and coalesce(error, '') in ('refused', 'off_topic', 'not_food', 'no_food')),
    'ai_failed24', (select count(*) from hl_ai_requests where created_at > now() - interval '24 hours' and (status = 'failed' or (status = 'refunded' and coalesce(error, '') not in ('refused', 'off_topic', 'not_food', 'no_food', 'duplicate', 'no_credits', 'concurrent')))),
    'pending_stuck', (select count(*) from hl_ai_requests where status = 'pending' and created_at < now() - interval '10 minutes'),
    'pi24', (select coalesce(sum(amount_pi), 0) from hl_purchases where status = 'completed' and created_at > now() - interval '24 hours'),
    'pi_prev', (select coalesce(sum(amount_pi), 0) from hl_purchases where status = 'completed' and created_at > now() - interval '48 hours' and created_at <= now() - interval '24 hours'),
    'reports', (select count(*) from hl_ai_reports),
    'db_bytes', pg_database_size(current_database()),
    'conns', (select count(*) from pg_stat_activity where datname = current_database()),
    'cron', v_cron,
    'flags', coalesce((select jsonb_object_agg(key, value) from hl_flags), '{}'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------- funnel for people who registered in the last p_days days
create or replace function hl_admin_funnel(p_days int default 30) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return (
    with f as (
      select c.username, coalesce(c.country, '??') as country,
        (c.age is not null and c.sex is not null and c.height_cm is not null and c.goal is not null and c.activity is not null) as profile_ok,
        exists (select 1 from hl_food_log l where l.username = c.username and not l.auto) as meal,
        exists (select 1 from hl_user_challenges u where u.username = c.username and u.status = 'completed') as challenge,
        exists (select 1 from hl_user_days d where d.username = c.username and d.day >= (c.created_at at time zone 'UTC')::date + 1) as d2,
        c.created_at <= now() - interval '7 days' as d7_elig,
        exists (select 1 from hl_user_days d where d.username = c.username and d.day >= (c.created_at at time zone 'UTC')::date + 7) as d7,
        case when exists (select 1 from hl_referrals r where r.invited = c.username) then 'invite' else 'direct' end as src
      from hl_profiles c
      where c.deleted_at is null and c.created_at >= now() - make_interval(days => greatest(1, least(p_days, 365)))
    )
    select jsonb_build_object(
      'overall', (select to_jsonb(t) from (select count(*) as registered, count(*) filter (where profile_ok) as profile_ok, count(*) filter (where meal) as meal, count(*) filter (where challenge) as challenge,
          count(*) filter (where d2) as d2, count(*) filter (where d7_elig) as d7_elig, count(*) filter (where d7) as d7 from f) t),
      'by_country', coalesce((select jsonb_agg(to_jsonb(t) order by t.registered desc) from (select country as key, count(*) as registered, count(*) filter (where profile_ok) as profile_ok, count(*) filter (where meal) as meal,
          count(*) filter (where challenge) as challenge, count(*) filter (where d2) as d2, count(*) filter (where d7_elig) as d7_elig, count(*) filter (where d7) as d7 from f group by country order by count(*) desc limit 8) t), '[]'::jsonb),
      'by_source', coalesce((select jsonb_agg(to_jsonb(t) order by t.registered desc) from (select src as key, count(*) as registered, count(*) filter (where profile_ok) as profile_ok, count(*) filter (where meal) as meal,
          count(*) filter (where challenge) as challenge, count(*) filter (where d2) as d2, count(*) filter (where d7_elig) as d7_elig, count(*) filter (where d7) as d7 from f group by src) t), '[]'::jsonb)
    )
  );
end $$;

-- ---------------------------------------------------------------- notification performance
create or replace function hl_admin_notif_perf(p_days int default 14) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return (
    with n as (
      select case
          when kind like 'once:streak\_%' then 'streak' when kind like 'once:weekly\_%' then 'weekly' when kind like 'once:risk\_%' then 'risk'
          when kind like 'once:cheer\_%' then 'cheer' when kind like 'once:duo\_turn\_%' then 'duo_turn' when kind like 'once:duo\_nudge\_%' then 'duo_nudge'
          when kind like 'once:duo\_renew\_%' then 'duo_renew' when kind like 'once:group\_%' then 'group' else kind end as kind,
        sent_at, opened_at
      from hl_notif_log where sent_at > now() - make_interval(days => greatest(1, least(p_days, 60)))
    )
    select jsonb_build_object(
      'by_kind', coalesce((select jsonb_agg(to_jsonb(t) order by t.sent desc) from (select kind, count(*) as sent, count(opened_at) as opened from n group by kind) t), '[]'::jsonb),
      'by_hour', coalesce((select jsonb_agg(to_jsonb(t) order by t.hour) from (select extract(hour from sent_at)::int as hour, count(*) as sent, count(opened_at) as opened from n where kind = 'reminder' group by 1) t), '[]'::jsonb)
    )
  );
end $$;

-- ---------------------------------------------------------------- weekly cost and revenue
create or replace function hl_admin_economics(p_weeks int default 8) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return (
    with w as (
      select (date_trunc('week', now())::date - (g * 7)) as wk from generate_series(0, greatest(1, least(p_weeks, 26)) - 1) g
    )
    select jsonb_build_object(
      'weeks', coalesce((select jsonb_agg(to_jsonb(t) order by t.week) from (
        select w.wk as week,
          (select coalesce(sum(est_cost_usd), 0) from hl_ai_requests r where r.created_at >= w.wk and r.created_at < w.wk + 7) as ai_cost,
          (select count(*) from hl_ai_requests r where r.created_at >= w.wk and r.created_at < w.wk + 7) as ai_n,
          (select coalesce(sum(amount_pi), 0) from hl_purchases p where p.status = 'completed' and p.created_at >= w.wk and p.created_at < w.wk + 7) as pi,
          (select count(*) from hl_purchases p where p.status = 'completed' and p.created_at >= w.wk and p.created_at < w.wk + 7) as purchases,
          (select count(distinct username) from hl_user_days d where d.day >= w.wk and d.day < w.wk + 7) as active
        from w) t), '[]'::jsonb),
      'top_users', coalesce((select jsonb_agg(to_jsonb(t) order by t.cost desc) from (
        select username, count(*) as n, coalesce(sum(est_cost_usd), 0) as cost from hl_ai_requests
        where created_at > now() - interval '30 days' group by username order by coalesce(sum(est_cost_usd), 0) desc limit 10) t), '[]'::jsonb)
    )
  );
end $$;

-- ---------------------------------------------------------------- experiment results
create or replace function hl_admin_experiments() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return coalesce((select jsonb_agg(to_jsonb(e) order by e.key) from (
    select x.key, x.title_ar, x.title_en, x.enabled, x.test_pct, coalesce((select jsonb_agg(to_jsonb(v) order by v.variant) from (
      select a.variant, count(*) as users,
        count(*) filter (where a.assigned_at <= now() - interval '1 day') as d1_elig,
        count(*) filter (where a.assigned_at <= now() - interval '1 day' and exists (select 1 from hl_user_days d where d.username = a.username and d.day >= (a.assigned_at at time zone 'UTC')::date + 1)) as d1,
        count(*) filter (where a.assigned_at <= now() - interval '7 days') as d7_elig,
        count(*) filter (where a.assigned_at <= now() - interval '7 days' and exists (select 1 from hl_user_days d where d.username = a.username and d.day >= (a.assigned_at at time zone 'UTC')::date + 7)) as d7,
        round(coalesce(avg((select count(*) from hl_user_days d where d.username = a.username and d.day >= (a.assigned_at at time zone 'UTC')::date)), 0)::numeric, 2) as avg_days
      from hl_experiment_assign a where a.exp_key = x.key group by a.variant) v), '[]'::jsonb) as variants
    from hl_experiments x) e), '[]'::jsonb);
end $$;

revoke all on function hl_admin_today(), hl_admin_funnel(int), hl_admin_notif_perf(int), hl_admin_economics(int), hl_admin_experiments() from public, anon, authenticated;
