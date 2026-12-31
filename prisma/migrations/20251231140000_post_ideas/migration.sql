create table if not exists "PostIdea" (
  "id" text not null,
  "body" text not null,
  "fromName" text not null,
  "status" text not null default 'new',
  "mediaMime" text,
  "mediaBytes" bytea,
  "createdAt" timestamp(3) not null default current_timestamp,
  "updatedAt" timestamp(3) not null default current_timestamp,
  constraint "PostIdea_pkey" primary key ("id")
);
create index if not exists "PostIdea_status_idx" on "PostIdea"("status");
create index if not exists "PostIdea_createdAt_idx" on "PostIdea"("createdAt");
