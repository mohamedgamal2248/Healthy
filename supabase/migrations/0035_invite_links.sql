-- Invite links that work: remember when an invite was first opened by someone else, so "never sent" and "opened but not accepted" can be told apart.
-- Only a time is stored, never who opened it. Additive and safe to run twice.
alter table hl_duos add column if not exists opened_at timestamptz;
