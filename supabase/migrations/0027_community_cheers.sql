-- One cheer per sender, recipient and day (primary key). Used by the community page ("encourage" on a friend's or Pioneer's day).
create table if not exists hl_cheers (
  from_user text not null,
  to_user text not null,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (from_user, to_user, day)
);
alter table hl_cheers enable row level security;
create index if not exists hl_cheers_to on hl_cheers (to_user, created_at desc);
