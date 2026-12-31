create table if not exists "Newsletter" (
  "id" text not null,
  "subject" text not null,
  "previewText" text not null default '',
  "status" text not null default 'draft',
  "ginaNote" text not null default '',
  "healthTip" text not null default '',
  "events" text not null default '',
  "offerCta" text not null default '',
  "foundations" text not null default '',
  "bodyHtml" text not null default '',
  "bodyText" text not null default '',
  "imageUrls" text not null default '[]',
  "editComment" text,
  "version" integer not null default 1,
  "month" text,
  "createdAt" timestamp(3) not null default current_timestamp,
  "updatedAt" timestamp(3) not null default current_timestamp,
  constraint "Newsletter_pkey" primary key ("id")
);
create index if not exists "Newsletter_status_idx" on "Newsletter"("status");

create table if not exists "NewsletterVersion" (
  "id" text not null,
  "newsletterId" text not null,
  "version" integer not null,
  "subject" text not null,
  "previewText" text not null,
  "snapshotJson" text not null,
  "createdBy" text not null,
  "createdAt" timestamp(3) not null default current_timestamp,
  constraint "NewsletterVersion_pkey" primary key ("id")
);
create index if not exists "NewsletterVersion_newsletterId_idx" on "NewsletterVersion"("newsletterId");

insert into "Newsletter" ("id", "subject", "previewText", "status", "month", "ginaNote")
values (
  'newsletter-2027-01',
  'January 2027 newsletter',
  'A note from Dr. Gina for January.',
  'needs_gina',
  '2027-01',
  'The January draft is waiting for Dr. Gina.'
)
on conflict ("id") do nothing;
