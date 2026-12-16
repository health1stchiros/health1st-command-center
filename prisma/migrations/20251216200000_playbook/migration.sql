create table "GinaTask" (
  "id" text primary key,
  "taskKey" text not null,
  "kind" text not null,
  "title" text not null,
  "script" text not null default '',
  "reelKey" text,
  "status" text not null default 'needs_gina',
  "editNote" text,
  "createdAt" timestamp(3) not null default current_timestamp
);
create unique index "GinaTask_taskKey_key" on "GinaTask"("taskKey");

create table "TrendSound" (
  "id" text primary key,
  "name" text not null,
  "link" text,
  "platform" text not null,
  "why" text not null,
  "expiresOn" text,
  "used" boolean not null default false,
  "createdAt" timestamp(3) not null default current_timestamp
);

create table "FunIdea" (
  "id" text primary key,
  "kind" text not null,
  "text" text not null,
  "createdAt" timestamp(3) not null default current_timestamp
);

insert into "GinaTask" ("id", "taskKey", "kind", "title", "script", "reelKey", "status")
select 'film-' || "reelKey", 'film-' || "reelKey", 'film', "title", "script", "reelKey", 'needs_gina'
from "StudioReel"
on conflict ("taskKey") do nothing;

insert into "GinaTask" ("id", "taskKey", "kind", "title", "script", "status") values
(
  'newsletter-2027-01',
  'newsletter-2027-01',
  'newsletter',
  'January 2027 newsletter, draft in GHL',
  '',
  'needs_gina'
)
on conflict ("taskKey") do nothing;

insert into "FunIdea" ("id", "kind", "text") values
('fun-hook-1', 'hook', 'They told me my son would never play sports.'),
('fun-hook-2', 'hook', 'Welcome to Health 1st. We are not your typical chiropractic office.'),
('fun-hook-3', 'hook', 'Start here. Here is how we can help your family.'),
('fun-hook-4', 'hook', 'What a first visit with Dr. Gina actually looks like.'),
('fun-hook-5', 'hook', 'The pressure used to adjust a baby is about a ripe tomato.'),
('fun-hook-6', 'hook', 'INSiGHT scans show how the nervous system is working.'),
('fun-hook-7', 'hook', 'Prenatal care with Dr. Gina, Webster Certified, in Inver Grove Heights.'),
('fun-hook-8', 'hook', 'At our office we see what desk and phone habits do all week.'),
('fun-hook-9', 'hook', 'Meet Finn, the office dog.'),
('fun-hook-10', 'hook', 'New-patient VIP self-pay $149 (a $249 value).'),
('fun-poll-1', 'poll', 'Where do you feel it most: neck, back, or both?'),
('fun-poll-2', 'poll', 'Are you new to Health 1st, or already part of the family?'),
('fun-poll-3', 'poll', 'What should we explain next: first visits, kids, or pregnancy care?'),
('fun-trend-1', 'trend', 'Office dog cameo with Finn.'),
('fun-trend-2', 'trend', 'Day in the life at the front desk.'),
('fun-trend-3', 'trend', 'Myth vs fact, one clinic myth at a time. No cure claims.'),
('fun-trend-4', 'trend', 'Guess the spine. A model, not a patient.'),
('fun-trend-5', 'trend', 'Kids adjustment day. Gentle care, no patient faces without consent.')
on conflict ("id") do nothing;
