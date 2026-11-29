-- Healthy Plus look: an accent colour for the app and an icon for the avatar (both optional; only used while Plus is active).
alter table hl_profiles add column if not exists accent text check (accent in ('blue','purple','rose'));
alter table hl_profiles add column if not exists avatar text check (avatar in ('leaf','heart','bolt','flame','star','trophy','dumbbell','carrot'));
