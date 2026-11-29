-- "Today's surprise": one tip / fact / mini challenge a day, opened by the user (no credits, no money). Rows only record which one was opened.
create table if not exists hl_surprises (
  username text not null references hl_profiles(username) on delete cascade,
  day date not null,
  rarity text not null check (rarity in ('common','rare')),
  idx int not null,
  opened_at timestamptz not null default now(),
  primary key (username, day)
);
alter table hl_surprises enable row level security;
revoke all on hl_surprises from anon, authenticated;
