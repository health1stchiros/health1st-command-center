-- Recording studio tables, talking reels, B-roll shots, and starter banks.
create table "StudioReel" (
  "id" text primary key,
  "reelKey" text not null,
  "title" text not null,
  "script" text not null,
  "sortOrder" integer not null default 0,
  "createdAt" timestamp(3) not null default current_timestamp
);
create unique index "StudioReel_reelKey_key" on "StudioReel"("reelKey");

create table "StudioShot" (
  "id" text primary key,
  "shotKey" text not null,
  "groupName" text not null,
  "title" text not null,
  "description" text not null,
  "seconds" integer not null,
  "filmed" boolean not null default false,
  "sortOrder" integer not null default 0
);
create unique index "StudioShot_shotKey_key" on "StudioShot"("shotKey");

create table "StudioAsset" (
  "id" text primary key,
  "kind" text not null,
  "title" text not null,
  "tag" text,
  "mime" text not null,
  "bytes" bytea not null,
  "createdAt" timestamp(3) not null default current_timestamp
);

create table "StudioMemo" (
  "id" text primary key,
  "title" text not null,
  "idea" text,
  "mime" text not null,
  "bytes" bytea not null,
  "createdAt" timestamp(3) not null default current_timestamp
);

create table "StudioIdea" (
  "id" text primary key,
  "bank" text not null,
  "title" text not null,
  "body" text not null,
  "createdAt" timestamp(3) not null default current_timestamp
);

insert into "StudioReel" ("id", "reelKey", "title", "script", "sortOrder") values
(
  'reel-about',
  'reel-about',
  'About us',
  $s$Welcome to Health 1st. I'm Dr. Gina. We're not your typical chiropractic office. For 15 plus years I've cared for families in Inver Grove Heights, from newborns to grandparents. We take time to listen, look at the nervous system, and look for the root cause. You'll meet the team at the front desk, and Finn, our office pup. Comment FIRST and we'll send what you need to get started. Comment ROOTED to save a seat at Rooted Together, the weekly Bible study at the clinic.$s$,
  1
),
(
  'reel-ethan',
  'reel-ethan',
  'Proof: Ethan''s story',
  $s$They told me my son would never play sports. I'm Dr. Gina. Chiropractic has been part of my life since I was young. I watched what it did for my dad's health, and that led me to this work. My biggest why came as a mom. My firstborn, Ethan, suddenly developed allergy-induced asthma. We followed every recommendation, and nothing improved. With specific neurological chiropractic adjustments and changes to his diet, Ethan's health turned around. The kid we were told would never play sports played soccer from age 4. Today he runs cross-country and track for Eagan High School. That journey is why I trained in prenatal and pediatric chiropractic with the ICPA and Life University. Every family's story is different. Comment FIRST and we'll send what a first visit looks like.$s$,
  2
),
(
  'reel-start',
  'reel-start',
  'How to work with us',
  $s$Start here. Here's how we can help your family. Family chiropractic, for newborns through grandparents. Prenatal chiropractic. Dr. Gina is Webster Certified and ICPA-trained. Pediatric chiropractic, with gentle care for babies and kids. INSiGHT scans, so you and Dr. Gina can see how the nervous system is working. Sunlighten infrared sauna. And SoftWave therapy. New-patient VIP self-pay is $149, a $249 value. Comment FIRST, or call or text 651-455-5463.$s$,
  3
),
(
  'reel-first-visit',
  'reel-first-visit',
  'What to expect at your first visit',
  $s$New here? Your first visit at Health 1st starts with a conversation, an exam, and INSiGHT scans, so Dr. Gina can build a plan that fits your family. No patient story, and no promise of a result. New-patient VIP self-pay is $149, a $249 value. Comment FIRST and we'll send what to expect, or call or text 651-455-5463.$s$,
  4
),
(
  'reel-insight',
  'reel-insight',
  'What INSiGHT scans show',
  $s$INSiGHT scans measure how your nervous system is working, so you and Dr. Gina have real information to build a care plan around your goals. The scan is part of a first visit, along with a conversation and an exam. Comment FIRST if you want to see what a visit looks like.$s$,
  5
),
(
  'reel-prenatal',
  'reel-prenatal',
  'Prenatal chiropractic',
  $s$Prenatal chiropractic at Health 1st is support for a comfortable, healthy pregnancy, whether you're trying to conceive, were told baby is breech, or are planning a natural VBAC. Dr. Gina is Webster Certified and ICPA-trained in prenatal care. Comment FIRST and we'll send what a first visit looks like.$s$,
  6
),
(
  'reel-kids',
  'reel-kids',
  'Kids and pediatric chiropractic',
  $s$Pediatric chiropractic at Health 1st is gentle care for babies, littles, and kids. The pressure used to adjust a baby is about what you'd use to check a tomato for ripeness. Dr. Gina is ICPA-trained in pediatric care. Comment FIRST if you want to know what a first visit looks like.$s$,
  7
),
(
  'reel-sauna',
  'reel-sauna',
  'Infrared sauna',
  $s$The Sunlighten infrared sauna at Health 1st supports detox and circulation and helps ease muscle tension. It's here in the office, alongside chiropractic care, INSiGHT scans, and SoftWave. Ask the front desk what a visit looks like, or comment FIRST.$s$,
  8
),
(
  'reel-softwave',
  'reel-softwave',
  'SoftWave',
  $s$SoftWave at Health 1st uses high-speed soundwaves that help kickstart your body's own repair process, for things like back, knee, and shoulder pain. Dr. Gina's office also offers family, prenatal, and pediatric chiropractic, INSiGHT scans, and the infrared sauna. Comment FIRST to see what a first visit looks like.$s$,
  9
)
on conflict ("reelKey") do nothing;

insert into "StudioShot" ("id", "shotKey", "groupName", "title", "description", "seconds", "sortOrder") values
('shot-office-room', 'shot-office-room', 'Office and adjustment table', 'Adjustment room', 'Wide shot of the room. No patient in frame.', 8, 1),
('shot-office-table', 'shot-office-table', 'Office and adjustment table', 'Empty table', 'Close shot of the table before anyone is on it.', 6, 2),
('shot-insight-setup', 'shot-insight-setup', 'INSiGHT scan equipment', 'Scan setup', 'The INSiGHT equipment, turned on, with nobody in the chair.', 8, 3),
('shot-insight-screen', 'shot-insight-screen', 'INSiGHT scan equipment', 'Screen only', 'The screen with no name and no scan result visible.', 5, 4),
('shot-sauna-door', 'shot-sauna-door', 'Infrared sauna', 'Sauna outside', 'The Sunlighten sauna door, closed.', 6, 5),
('shot-sauna-inside', 'shot-sauna-inside', 'Infrared sauna', 'Sauna inside', 'Empty interior. No person inside.', 6, 6),
('shot-softwave', 'shot-softwave', 'SoftWave', 'SoftWave unit', 'The SoftWave unit in the room, not in use on a person.', 8, 7),
('shot-finn-office', 'shot-finn-office', 'Finn the office dog', 'Finn in the office', 'Finn walking through the office. No patients.', 6, 8),
('shot-finn-hello', 'shot-finn-hello', 'Finn the office dog', 'Finn says hello', 'Finn near the front, still with no patients in frame.', 6, 9),
('shot-desk', 'shot-desk', 'Front desk welcome', 'Front desk', 'The desk, ready for the day, with no patient at it.', 8, 10),
('shot-welcome', 'shot-welcome', 'Front desk welcome', 'From the door', 'The welcome area as someone walks in. Empty of patients.', 6, 11),
('shot-exterior', 'shot-exterior', 'Exterior and signage', 'Building', 'The clinic building from the sidewalk.', 8, 12),
('shot-sign', 'shot-sign', 'Exterior and signage', 'Sign', 'The Health 1st sign, readable.', 5, 13),
('shot-gina', 'shot-gina', 'Team candids', 'Dr. Gina', 'Dr. Gina in the office, not with a patient.', 8, 14),
('shot-team', 'shot-team', 'Team candids', 'The team', 'The team together. No patients in the frame.', 8, 15)
on conflict ("shotKey") do nothing;

insert into "StudioIdea" ("id", "bank", "title", "body") values
('idea-talk-tour', 'talking', 'Front door to front desk', 'A 20-second walk from the front door to the front desk. Dr. Gina or the team narrates. No patients.'),
('idea-talk-bring', 'talking', 'What to bring', 'What a new family should bring to a first visit with Dr. Gina. Keep it practical. No health history on camera.'),
('idea-talk-finn', 'talking', 'A day with Finn', 'Short clips of Finn around the office, with a hello from the front desk.'),
('idea-trend-sports', 'trend', 'They told me my son would never play sports', 'Open on that line, then Dr. Gina tells Ethan''s story in her own words. End with Comment FIRST.'),
('idea-trend-start', 'trend', 'START HERE', 'Menu-style reel of the services: family, prenatal, and pediatric chiropractic, INSiGHT scans, infrared sauna, and SoftWave.'),
('idea-trend-typical', 'trend', 'Not your typical chiropractic office', 'Welcome line, then one fact about Dr. Gina and one shot of Finn.')
on conflict ("id") do nothing;
