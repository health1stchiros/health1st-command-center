-- Week 1 Foundations cleanup is finished. Nothing is posted or scheduled.

update "ReviewItem"
set
  "plannedDate" = '2026-12-17',
  "plannedTimeCt" = null,
  "link" = 'https://www.canva.com/d/hmAvKGb-4T99gr5',
  "mediaJson" = '[{"url":"https://www.canva.com/d/hmAvKGb-4T99gr5","type":"canva"}]',
  "badges" = '["Due tomorrow, Thu Dec 17"]',
  "currentStatus" = 'needs_review',
  "notes" = 'Draft only. Nothing is posted or scheduled. Team Office cleared this on brand. Cleanup is finished. Due Thu Dec 17. Page 2 is a family-room photo. Page 3 is the barn-door hallway, not a sign photo. The page 1 photo is Dr. Gina from Dec 2024, cropped so neither child''s face is in frame. Add the Instagram poll and link stickers in the app when posting. Any health-panel line stays off until the Foundations offer card is answered. Design DAHduDP95ks.',
  "updatedAt" = current_timestamp
where "postKey" = 'w1-story-poll';

update "ReviewItem"
set
  "link" = 'https://www.canva.com/d/-rfZXjKtbBAjX0x',
  "mediaJson" = '[{"url":"https://www.canva.com/d/-rfZXjKtbBAjX0x","type":"canva"}]',
  "badges" = '[]',
  "currentStatus" = 'needs_review',
  "script" = 'Page 4 still carries the line "Dr. Gina leads Weeks 2 and 3". Page 2 still has a blank top tier on its pyramid. Page 3 needs a hands-writing clip (shot S10b) in that space when the reel is edited.',
  "notes" = 'Draft only. Nothing is posted or scheduled. Team Office cleared this on brand. Cleanup is finished. Page 1 photo is from Dec 2024, cropped so the baby''s face is out of frame. A hands-writing clip is still needed for page 3. Any health-panel line stays off until the Foundations offer card is answered. Design DAHduDNlfIc.',
  "updatedAt" = current_timestamp
where "postKey" = 'w1-reel-cards';

update "ReviewItem"
set
  "link" = 'https://www.canva.com/d/kPngCpMDrbcDEIF',
  "mediaJson" = '[{"url":"https://www.canva.com/d/kPngCpMDrbcDEIF","type":"canva"}]',
  "badges" = '[]',
  "currentStatus" = 'needs_review',
  "script" = 'Page 4, top tier of the pyramid, now reads "Small online group". Page 1 is the dresser and wood art. Page 4 photo is the desk and laptop, a staff member from behind, no face. Page 7 is the hallway.',
  "notes" = 'Draft only. Nothing is posted or scheduled. Team Office cleared this on brand. Cleanup is finished. One of the two Week 1 carousels. Any health-panel line stays off until the Foundations offer card is answered. Design DAHduFB0Yuk.',
  "updatedAt" = current_timestamp
where "postKey" = 'w1-carousel-yuk';

update "ReviewItem"
set
  "link" = 'https://www.canva.com/d/TZaspXyAAdqQdDW',
  "mediaJson" = '[{"url":"https://www.canva.com/d/TZaspXyAAdqQdDW","type":"canva"}]',
  "badges" = '[]',
  "currentStatus" = 'needs_review',
  "script" = 'Page 7 is the dresser and wood art. Page 1 shows Dr. Gina holding a baby. Page 3 shows an adult adjustment. Those patient faces are on the front-desk photo-release card.',
  "notes" = 'Draft only. Nothing is posted or scheduled. Team Office cleared this on brand. Cleanup is finished. One of the two Week 1 carousels. Any health-panel line stays off until the Foundations offer card is answered. Design DAHduGer9Zc.',
  "updatedAt" = current_timestamp
where "postKey" = 'w1-carousel-zc';

update "ReviewItem"
set
  "link" = 'https://www.canva.com/d/DS7ig65fWN7JyYF',
  "mediaJson" = '[{"url":"https://www.canva.com/d/DS7ig65fWN7JyYF","type":"canva"}]',
  "badges" = '[]',
  "currentStatus" = 'needs_review',
  "notes" = 'Draft only. Nothing is posted or scheduled. Team Office cleared this on brand. Cleanup is finished. Page 1 shows a baby. That release check is on the front-desk photo card. Add the Instagram poll and link stickers in the app when posting. Any health-panel line stays off until the Foundations offer card is answered. Design DAHduEg6LKA.',
  "updatedAt" = current_timestamp
where "postKey" = 'w1-story';

update "ReviewItem"
set
  "link" = 'https://www.canva.com/d/KF6q-6_EleCfk3I',
  "mediaJson" = '[{"url":"https://www.canva.com/d/KF6q-6_EleCfk3I","type":"canva"}]',
  "badges" = '[]',
  "currentStatus" = 'needs_review',
  "notes" = 'Draft only. Nothing is posted or scheduled. Team Office cleared this on brand. Cleanup is finished. Page 4 still carries the line "Dr. Gina leads Weeks 2 and 3". A baby and a seated adult are in the photos. That release check is on the front-desk photo card. Add the Instagram poll and link stickers in the app when posting. Any health-panel line stays off until the Foundations offer card is answered. Design DAHduC0NP30.',
  "updatedAt" = current_timestamp
where "postKey" = 'w1-story-set';

update "DecisionPrompt"
set "prompt" = 'Check charts for signed media releases for the Jan 19 and Dec 22 adjustment photos, Dec 26 slide 1 and Jan 19 (same patient on the table), and the Jan 7 infant photo. Dec 22 cover photo (Canva MAGhoVXo3wQ): release on file, or use a different photo? Patient faces: DAHduEg6LKA page 1 (baby), DAHduC0NP30 (baby and a seated adult), DAHduGer9Zc page 1 (Dr. Gina holding a baby), DAHduGer9Zc page 3 (adult adjustment).'
where "id" = 'open-chart-photos';

insert into "DecisionPrompt" ("id", "audience", "kind", "title", "prompt", "linkedKeys") values
('open-hands-writing', 'desk', 'open', 'A hands-writing clip for DAHduDNlfIc page 3.', '', 'w1-reel-cards')
on conflict ("id") do nothing;
