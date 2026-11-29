-- "This refusal was wrong" reports from the AI page: what was declined and why, so the filter can be tuned from real cases.
create table if not exists hl_ai_reports (
  id bigserial primary key,
  username text not null,
  kind text not null,
  reason text not null,
  text text not null default '',
  created_at timestamptz not null default now()
);
alter table hl_ai_reports enable row level security;
create index if not exists hl_ai_reports_created on hl_ai_reports (created_at desc);
