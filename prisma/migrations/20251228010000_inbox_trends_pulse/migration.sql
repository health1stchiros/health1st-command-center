alter table "ReviewItem" add column if not exists "keyword" text;
alter table "ReviewItem" add column if not exists "readiness" text;
alter table "ReviewItem" add column if not exists "readinessNote" text;
alter table "ReviewItem" add column if not exists "suggestedSchedule" text;

create table if not exists "TrendingVideo" (
  "id" text primary key,
  "weekLabel" text not null,
  "title" text not null,
  "reachBadge" text not null,
  "viralExample" text not null,
  "hook" text not null,
  "readyVersion" text not null,
  "keyword" text not null,
  "filmed" boolean not null default false,
  "createdAt" timestamp(3) not null default current_timestamp,
  "updatedAt" timestamp(3) not null default current_timestamp
);

create table if not exists "PatientPulse" (
  "id" text primary key,
  "kind" text not null,
  "body" text not null,
  "createdAt" timestamp(3) not null default current_timestamp
);
