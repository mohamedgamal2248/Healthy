-- Healthy Plus trial: 3 days of subscriber features (plan, shopping list, weekly report, insights) with NO credits, once per account.
create table if not exists hl_plus_trials (
  username text primary key references hl_profiles(username) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table hl_plus_trials enable row level security;

-- Grants the trial only to someone who has never had a subscription row and never had a trial. Returns true when granted.
create or replace function hl_grant_plus_trial(p_user text, p_days int) returns boolean language plpgsql set search_path = public as $$
declare v_n int;
begin
  perform pg_advisory_xact_lock(hashtext(p_user));
  if exists (select 1 from hl_subscriptions where username = p_user) then return false; end if;
  insert into hl_plus_trials (username) values (p_user) on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n = 0 then return false; end if;
  insert into hl_subscriptions (username, plan_key, started_at, expires_at)
  values (p_user, 'plus_trial', now(), now() + make_interval(days => p_days));
  return true;
end $$;

-- A paid plan bought during the trial starts today (the trial days are not added on top).
create or replace function hl_complete_purchase(p_purchase uuid, p_txid text, p_credits int, p_days int)
returns text language plpgsql set search_path = public as $$
declare pr hl_purchases%rowtype; v_start timestamptz;
begin
  select * into pr from hl_purchases where id = p_purchase for update;
  if not found then raise exception 'purchase not found'; end if;
  if pr.status = 'completed' then return 'already_completed'; end if;
  if pr.status not in ('pending','approved') then raise exception 'purchase is %', pr.status; end if;
  perform pg_advisory_xact_lock(hashtext(pr.username));

  update hl_purchases set status = 'completed', txid = p_txid, completed_at = now() where id = p_purchase;

  if pr.kind = 'pack' then
    insert into hl_credit_ledger (username, change, balance_kind, reason, related_purchase_id)
    values (pr.username, p_credits, 'pack', 'purchase', p_purchase);
  else
    perform hl_settle_plan_expiry(pr.username);
    select case when (select plan_key from hl_subscriptions where username = pr.username) = 'plus_trial' then now()
                else greatest(now(), coalesce((select expires_at from hl_subscriptions where username = pr.username), now())) end
      into v_start;
    insert into hl_subscriptions (username, plan_key, started_at, expires_at, source_purchase_id)
    values (pr.username, pr.item_key, now(), v_start + make_interval(days => p_days), p_purchase)
    on conflict (username) do update
      set plan_key = excluded.plan_key, started_at = excluded.started_at, expires_at = excluded.expires_at, source_purchase_id = excluded.source_purchase_id;
    insert into hl_credit_ledger (username, change, balance_kind, reason, related_purchase_id)
    values (pr.username, p_credits, 'plan', 'plan_grant', p_purchase);
  end if;
  return 'completed';
end $$;

-- Balances also say which plan is active (so the app can tell a trial from a paid plan).
drop function if exists hl_credit_balances(text);
create or replace function hl_credit_balances(p_user text)
returns table (plan int, pack int, trial int, plan_expires_at timestamptz, plan_key text) language plpgsql set search_path = public as $$
begin
  if exists (select 1 from hl_subscriptions s where s.username = p_user and s.expires_at <= now())
     and coalesce((select sum(change) from hl_credit_ledger where username = p_user and balance_kind = 'plan'), 0) > 0 then
    perform pg_advisory_xact_lock(hashtext(p_user));
    perform hl_settle_plan_expiry(p_user);
  end if;
  return query
    select
      coalesce(sum(change) filter (where balance_kind = 'plan'), 0)::int,
      coalesce(sum(change) filter (where balance_kind = 'pack'), 0)::int,
      coalesce(sum(change) filter (where balance_kind = 'trial'), 0)::int,
      (select expires_at from hl_subscriptions where username = p_user),
      (select s.plan_key from hl_subscriptions s where s.username = p_user)
    from hl_credit_ledger where username = p_user;
end $$;

revoke all on function hl_grant_plus_trial(text, int), hl_complete_purchase(uuid, text, int, int), hl_credit_balances(text) from public, anon, authenticated;
