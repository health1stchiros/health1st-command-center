alter table "ReviewItem" add column if not exists "scheduleReason" text;
alter table "ReviewItem" add column if not exists "purpose" text;
alter table "ReviewItem" add column if not exists "authorityAngle" text;
alter table "ReviewItem" add column if not exists "offer" text;
alter table "ReviewItem" add column if not exists "needsFilming" boolean not null default false;
alter table "ReviewItem" add column if not exists "filmingBrief" text;

alter table "PostIdea" add column if not exists "kind" text not null default 'idea';
alter table "PostIdea" add column if not exists "link" text;
alter table "PostIdea" add column if not exists "note" text;

create table if not exists "AppSetting" (
  "id" text not null,
  "value" text not null,
  "updatedAt" timestamp(3) not null default current_timestamp,
  constraint "AppSetting_pkey" primary key ("id")
);
