create table if not exists "ServerError" (
  "id" text not null,
  "route" text not null,
  "method" text not null,
  "message" text not null,
  "stack" text not null,
  "createdAt" timestamp(3) not null default current_timestamp,
  constraint "ServerError_pkey" primary key ("id")
);
create index if not exists "ServerError_createdAt_idx" on "ServerError"("createdAt");
