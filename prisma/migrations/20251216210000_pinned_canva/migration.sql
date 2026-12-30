alter table "ReviewItem" add column "cta" text;
alter table "ReviewItem" add column "hashtags" text;
alter table "ReviewItem" add column "audioNote" text;
alter table "ReviewItem" add column "googleCopy" text;
alter table "ReviewItem" add column "badges" text;
alter table "ReviewItem" add column "canvaAlt" text;

update "ReviewItem" set
  "title" = '1. About Dr. Gina',
  "format" = 'Carousel',
  "hook" = 'Hi, neighbor! 👋 Meet the heart behind Health 1st.',
  "caption" = $c$Hi, neighbor! 👋 Meet the heart behind Health 1st.

Dr. Gina Rivas-Castro, DC saw what chiropractic meant for her dad's health at a young age, and it led her to this work.
She cares for families from newborns to grandparents, with certifications through the ICPA and Life University.
Mom to Ethan and Eliana 👧👦 · HYROX training partner to her daughter 🏋️‍♀️ · Texas roots, Minnesota home 🤠❄️
[Dr. Gina: add your own line here]

👇 Comment FIRST and we'll send you what to expect at your first visit.

Health 1st Chiropractic & Wellness Center · 2922 Upper 55th St. E, Inver Grove Heights, MN 55076 · 651-455-5463 · health1stchiros.com$c$,
  "cta" = 'Comment FIRST. TikTok version: Call 651-455-5463 or tap the link in bio.',
  "hashtags" = '#InverGroveHeightsMN #InverGroveHeightsChiropractor #TwinCitiesChiropractor #FamilyChiropractor #PediatricChiropractic #ChiroMom #MeetTheDoctor #Health1stChiropractic',
  "audioNote" = 'Reel version: a warm, upbeat acoustic sound from Instagram''s Trending list the week it is filmed, kept low under the voiceover. TikTok: Commercial Music Library only.',
  "googleCopy" = null,
  "badges" = '["Patient photo needs a signed release (slides 1 and 3)","Photo placeholder (slides 4 and 5)","Brand check pending (COO)"]',
  "link" = 'https://www.canva.com/d/r4MZbp-AsudQppg',
  "canvaAlt" = 'https://www.canva.com/folder/FAHd6qt0aOQ',
  "script" = $s$Slide 1. Meet Dr. Gina Rivas-Castro, DC. The heart behind Health 1st. Swipe to get to know her. Photo: Dr. Gina adjusting a baby. Patient photo: signed release required.
Slide 2. Where it started. From an early age, Dr. Gina saw what chiropractic meant for her father's health. That's what drew her to this work.
Slide 3. Caring for families, newborns to grandparents. Doctorate of Chiropractic from Northwestern Health Sciences University, plus certifications with the ICPA and Life University. Photo: Dr. Gina with a baby. Patient photo: signed release required.
Slide 4. Mom to Ethan and Eliana. Beach days, big hikes, and HYROX training with her daughter. Photo placeholder.
Slide 5. Texas roots, Minnesota home. She and her family live in the Inver Grove Heights area. Photo placeholder.
Slide 6. Come say hi. Comment FIRST and we'll send you what to expect at your first visit, or call 651-455-5463.
Reel cover design DAHd6o6XBho. Canva folder: https://www.canva.com/folder/FAHd6qt0aOQ$s$,
  "notes" = 'Draft only. Nothing is posted. Reel cover design DAHd6o6XBho still has terracotta bands; swap in a full-bleed frame once the reel is filmed. Dr. Gina still needs to add her own caption line.',
  "platforms" = '["instagram","tiktok"]',
  "series" = 'Pinned Instagram @health1stchirosmn',
  "currentStatus" = 'needs_review',
  "isSample" = false,
  "incomplete" = false,
  "complianceHold" = false,
  "assignee" = 'Raquel Diehl',
  "plannedDate" = '2026-12-16',
  "plannedTimeCt" = '07:30',
  "updatedAt" = current_timestamp
where "postKey" = 'pin-about-us';

update "ReviewItem" set
  "title" = '2. Proof: Ethan''s story + reviews',
  "format" = 'Carousel',
  "hook" = 'The reason we do this has a name: Ethan. 💛',
  "caption" = $c$The reason we do this has a name: Ethan. 💛

When Dr. Gina's firstborn, Ethan, suddenly developed allergy-induced asthma, she was determined to find answers.
That experience ignited her passion for further education in prenatal and pediatric chiropractic, with certifications through the ICPA and Life University.
Every family's story is different, and we'll always listen and help you get to the why. 🌿
Swipe for a few kind words from our Health 1st family. 🤍

👇 Comment FIRST and we'll send you what to expect at your first visit.

Health 1st Chiropractic & Wellness Center · 2922 Upper 55th St. E, Inver Grove Heights, MN 55076 · 651-455-5463 · health1stchiros.com$c$,
  "cta" = 'Comment FIRST. Backup: call 651-455-5463.',
  "hashtags" = '#InverGroveHeightsMN #InverGroveHeightsChiropractor #TwinCitiesWellness #Health1stFamily #CommunityCare #PediatricChiropractic #ChiroMom #FamilyChiropractor',
  "audioNote" = 'Reel version: a soft piano or acoustic trending sound, low under Dr. Gina''s voice. TikTok: Commercial Music Library only.',
  "googleCopy" = null,
  "badges" = '["Photo placeholder (slide 2)","Brand check pending (COO)"]',
  "link" = 'https://www.canva.com/d/qoI-mt_0x_8AGki',
  "canvaAlt" = 'https://www.canva.com/d/JEzw2lwO9AJZT7h',
  "script" = $s$Slide 1. The reason we do this has a name: Ethan. Dr. Gina's story, plus kind words from our Health 1st family.
Slide 2. Ethan's story. When her firstborn, Ethan, suddenly developed allergy-induced asthma, Dr. Gina was determined to find answers. Photo placeholder.
Slide 3. It shaped how she cares. That experience ignited her passion for further education in prenatal and pediatric chiropractic, with certifications through the ICPA and Life University.
Slide 4. Kind words. "This company really cares for their patients. Very friendly staff." Derrick R. "They are fun and they care." Steve H.
Slide 5. Thank you. "Dr Gina is a 1st rate chiropractor in a first rate facility." Tom L. "Loved this place Dr Gina is great … I would recommend this place to anyone." Lance M.
Slide 6. We'd love to hear yours. Comment FIRST or call 651-455-5463.
Alt single review quote is the second Canva link. Reel cover design DAHd6lSqt4A.$s$,
  "notes" = 'HOLD: do not post a reviewer''s name or quote until written permission is on file. Raquel should confirm Derrick R., Steve H., Tom L., and Lance M. Canva folder: https://www.canva.com/folder/FAHd6qt0aOQ',
  "platforms" = '["instagram","tiktok"]',
  "series" = 'Pinned Instagram @health1stchirosmn',
  "currentStatus" = 'needs_review',
  "isSample" = false,
  "incomplete" = false,
  "complianceHold" = false,
  "assignee" = 'Raquel Diehl',
  "plannedDate" = '2026-12-16',
  "plannedTimeCt" = '12:30',
  "updatedAt" = current_timestamp
where "postKey" = 'pin-ethan-story';

update "ReviewItem" set
  "title" = '3. How to work with us',
  "format" = 'Carousel',
  "hook" = 'START HERE ✨ Here''s how to work with us ⤵️',
  "caption" = $c$START HERE ✨ Here's how to work with us ⤵️

🏡 Family chiropractic for newborns to grandparents · 🤰👶 prenatal + pediatric care
📊 INSiGHT nerve scans, so you and Dr. Gina can get to the why and build a plan around your goals
♨️ Sunlighten infrared sauna + 🌊 SoftWave therapy, all under one roof
New-patient VIP self-pay $149 (a $249 value). Book at https://portal.sked.life/new-patient?key=295b8388573c58189c46526f3f23133b95ddc43b6c3b23c93befc35e8fbd6f1d (link in bio). Learn more at health1stchiros.com/new-patients, or call 651-455-5463.

👇 Comment FIRST and we'll send you what to expect at your first visit.

Health 1st Chiropractic & Wellness Center · 2922 Upper 55th St. E, Inver Grove Heights, MN 55076 · 651-455-5463 · health1stchiros.com$c$,
  "cta" = 'Comment FIRST. Backup: call 651-455-5463 or the link in bio.',
  "hashtags" = '#InverGroveHeightsMN #InverGroveHeightsChiropractor #TwinCitiesChiropractor #FamilyChiropractic #PrenatalChiropractic #PediatricChiropractic #InfraredSauna #SoftWaveTherapy',
  "audioNote" = null,
  "googleCopy" = $g$START HERE ✨ How to work with us at Health 1st in Inver Grove Heights.

Family, prenatal and pediatric chiropractic, INSiGHT nerve scans, a Sunlighten infrared sauna and SoftWave therapy, all under one roof.

New-patient VIP self-pay $149 (a $249 value). Book at https://portal.sked.life/new-patient?key=295b8388573c58189c46526f3f23133b95ddc43b6c3b23c93befc35e8fbd6f1d, or tap Call now to get on the schedule. Learn more at health1stchiros.com/new-patients.

Health 1st Chiropractic & Wellness Center · 2922 Upper 55th St. E, Inver Grove Heights, MN 55076$g$,
  "badges" = '["Patient photo needs a signed release (slides 1, 2, 3 and 5)","Brand check pending (COO)"]',
  "link" = 'https://www.canva.com/d/xuJMTjhCiwr9WHw',
  "canvaAlt" = 'https://www.canva.com/folder/FAHd6qt0aOQ',
  "script" = $s$Slide 1. How to work with us at Health 1st. Everything we offer, under one roof in Inver Grove Heights. Patient photo: signed release required.
Slide 2. Family chiropractic, newborns to grandparents. Gentle, specific neurological adjustments for the whole family. Patient photo: signed release required.
Slide 3. Prenatal and pediatric. Gentle care for moms-to-be, babies and kids. Dr. Gina holds certifications with the ICPA and Life University. Patient photo: signed release required.
Slide 4. INSiGHT nerve scans. Get to the why. Hands only in the photo.
Slide 5. Infrared sauna and SoftWave, all under one roof. Patient in the SoftWave photo: signed release required.
Slide 6. New-patient VIP self-pay $149 (a $249 value). Book at the Sked link, learn more at health1stchiros.com/new-patients, comment FIRST, or call 651-455-5463.
Slide 7. What happens at your first visit: your story, INSiGHT scans, a gentle exam, your plan. The $149 VIP line is on this slide. Standalone first-visit design DAHd6ZkUQpM.
The $149 visit on the website includes a consultation, exam and INSiGHT nerve scans. A same-day first adjustment is billed separately. The care plan is reviewed at the second visit.$s$,
  "notes" = 'Draft only. Nothing is posted. CTA is Comment FIRST. Set ManyChat FIRST to Exact Match on this post. Booking is the Sked link. health1stchiros.com/new-patients is learn more, not the only booking path. Canva folder: https://www.canva.com/folder/FAHd6qt0aOQ',
  "platforms" = '["instagram","tiktok"]',
  "series" = 'Pinned Instagram @health1stchirosmn',
  "currentStatus" = 'needs_review',
  "isSample" = false,
  "incomplete" = false,
  "complianceHold" = false,
  "assignee" = 'Raquel Diehl',
  "plannedDate" = '2026-12-16',
  "plannedTimeCt" = '19:30',
  "updatedAt" = current_timestamp
where "postKey" = 'pin-how-to-work';

update "StudioReel" set
  "title" = 'About Dr. Gina, to film',
  "script" = 'Hi, I''m Dr. Gina. I saw what chiropractic meant for my dad''s health when I was young, and it led me to this work. I care for families from newborns to grandparents. One fun fact: I train for HYROX with my daughter, and I still have Texas roots in a Minnesota home. Comment FIRST and we''ll send what to expect at your first visit.'
where "reelKey" = 'reel-about';

update "StudioReel" set
  "title" = 'Ethan''s story, to film',
  "script" = 'The reason we do this has a name: Ethan. When my firstborn suddenly developed allergy-induced asthma, I was determined to find answers. That experience ignited my passion for further education in prenatal and pediatric chiropractic, with certifications through the ICPA and Life University. Every family''s story is different, and I''ll always listen and help you get to the why. Comment FIRST. No outcome or cure claims. Only with Ethan''s OK on camera.'
where "reelKey" = 'reel-ethan';

update "StudioReel" set
  "title" = 'How to work with us, walk-through',
  "script" = 'A short walk from the front door to the front desk, then the scan, then the adjusting room. End on Comment FIRST.'
where "reelKey" = 'reel-start';

update "GinaTask" set
  "title" = 'About Dr. Gina, to film',
  "script" = 'Hi, I''m Dr. Gina. I saw what chiropractic meant for my dad''s health when I was young, and it led me to this work. I care for families from newborns to grandparents. One fun fact: I train for HYROX with my daughter, and I still have Texas roots in a Minnesota home. Comment FIRST and we''ll send what to expect at your first visit.',
  "status" = 'needs_gina',
  "kind" = 'film',
  "reelKey" = 'reel-about'
where "taskKey" = 'film-reel-about';

update "GinaTask" set
  "title" = 'Ethan''s story, to film',
  "script" = 'The reason we do this has a name: Ethan. When my firstborn suddenly developed allergy-induced asthma, I was determined to find answers. That experience ignited my passion for further education in prenatal and pediatric chiropractic, with certifications through the ICPA and Life University. Every family''s story is different, and I''ll always listen and help you get to the why. Comment FIRST. No outcome or cure claims. Only with Ethan''s OK on camera.',
  "status" = 'needs_gina',
  "kind" = 'film',
  "reelKey" = 'reel-ethan'
where "taskKey" = 'film-reel-ethan';

update "GinaTask" set
  "title" = 'How to work with us, walk-through',
  "script" = 'A short walk from the front door to the front desk, then the scan, then the adjusting room. End on Comment FIRST.',
  "status" = 'needs_gina',
  "kind" = 'film',
  "reelKey" = 'reel-start'
where "taskKey" = 'film-reel-start';
