alter table "ReviewItem" add column if not exists "scheduledPlatforms" text;
alter table "ReviewItem" add column if not exists "ghlPostIds" text;
alter table "ReviewItem" add column if not exists "scheduleError" text;
