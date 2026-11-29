-- A duo that both friends took part in renews itself for another 7 days (one successor per duo), keeping the shared streak going.
alter table hl_duos add column if not exists renewed_from uuid references hl_duos(id) on delete set null;
alter table hl_duos add column if not exists chain_start date;
alter table hl_duos add column if not exists auto_renew boolean not null default true;
update hl_duos set chain_start = start_date where chain_start is null;
create unique index if not exists hl_duos_renewed_from on hl_duos (renewed_from) where renewed_from is not null;
