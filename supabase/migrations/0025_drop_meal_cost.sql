-- The Egyptian-pound cost estimate is gone: it was never shown to users and meant nothing outside Egypt.
alter table hl_meals drop column if exists cost_egp;
