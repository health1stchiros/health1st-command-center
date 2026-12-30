create table if not exists "ClosingCheck" (
  "id" text not null,
  "day" text not null,
  "itemKey" text not null,
  "done" boolean not null,
  "actorName" text not null,
  "tickedAt" timestamp(3) not null default current_timestamp,
  constraint "ClosingCheck_pkey" primary key ("id")
);

create unique index if not exists "ClosingCheck_day_itemKey_key" on "ClosingCheck"("day", "itemKey");
create index if not exists "ClosingCheck_day_idx" on "ClosingCheck"("day");
