-- Clinic rule: never name Dr. Tapper or a naturopath, and no $299 price.
update "ReviewItem" set
  "caption" = replace("caption", '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'),
  "script" = replace(coalesce("script", ''), '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'),
  "notes" = replace(coalesce("notes", ''), '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'),
  "hook" = replace(coalesce("hook", ''), '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'),
  "googleCopy" = replace(coalesce("googleCopy", ''), '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'),
  "updatedAt" = current_timestamp
where "caption" like '%Dr. Tapper%'
   or coalesce("script", '') like '%Dr. Tapper%'
   or coalesce("notes", '') like '%Dr. Tapper%'
   or coalesce("hook", '') like '%Dr. Tapper%'
   or coalesce("googleCopy", '') like '%Dr. Tapper%'
   or "caption" like '%$299%'
   or coalesce("script", '') like '%$299%';

update "ReviewItem" set
  "caption" = replace(replace(replace("caption", 'Dr. Jessica Tapper', ''), 'Dr. Tapper', ''), '$299', ''),
  "script" = replace(replace(replace(coalesce("script", ''), 'Dr. Jessica Tapper', ''), 'Dr. Tapper', ''), '$299', ''),
  "notes" = replace(replace(replace(coalesce("notes", ''), 'Dr. Jessica Tapper', ''), 'Dr. Tapper', ''), '$299', ''),
  "hook" = replace(replace(replace(coalesce("hook", ''), 'Dr. Jessica Tapper', ''), 'Dr. Tapper', ''), '$299', ''),
  "googleCopy" = replace(replace(replace(coalesce("googleCopy", ''), 'Dr. Jessica Tapper', ''), 'Dr. Tapper', ''), '$299', ''),
  "cta" = replace(replace(replace(coalesce("cta", ''), 'Dr. Jessica Tapper', ''), 'Dr. Tapper', ''), '$299', ''),
  "updatedAt" = current_timestamp
where "caption" ilike '%tapper%' or coalesce("script", '') ilike '%tapper%' or coalesce("notes", '') ilike '%tapper%'
   or coalesce("hook", '') ilike '%tapper%' or coalesce("googleCopy", '') ilike '%tapper%' or coalesce("cta", '') ilike '%tapper%'
   or "caption" like '%$299%' or coalesce("script", '') like '%$299%' or coalesce("notes", '') like '%$299%';

update "StudioReel" set
  "script" = replace(replace(replace("script", '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'), 'Dr. Tapper', ''), '$299', ''),
  "title" = replace(replace("title", 'Dr. Tapper', ''), '$299', '')
where "script" ilike '%tapper%' or "title" ilike '%tapper%' or "script" like '%$299%' or "title" like '%$299%';

update "StudioIdea" set
  "body" = replace(replace(replace("body", '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'), 'Dr. Tapper', ''), '$299', ''),
  "title" = replace(replace("title", 'Dr. Tapper', ''), '$299', '')
where "body" ilike '%tapper%' or "title" ilike '%tapper%' or "body" like '%$299%' or "title" like '%$299%';

update "FunIdea" set
  "text" = replace(replace(replace("text", '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'), 'Dr. Tapper', ''), '$299', '')
where "text" ilike '%tapper%' or "text" like '%$299%';

update "GinaTask" set
  "script" = replace(replace(replace("script", '🧡 A $299 annual health panel is included, with a written follow-up from Dr. Tapper.', '🧡 An annual health panel is included.'), 'Dr. Tapper', ''), '$299', ''),
  "title" = replace(replace("title", 'Dr. Tapper', ''), '$299', '')
where "script" ilike '%tapper%' or "title" ilike '%tapper%' or "script" like '%$299%' or "title" like '%$299%';

insert into "DecisionPrompt" ("id", "audience", "kind", "title", "prompt", "linkedKeys") values
('open-reels', 'desk', 'open', 'Reel videos needed for the Jan–Feb posts.', '', ''),
('open-okays', 'desk', 'open', 'Team okays to appear in the stretch reel, desk reel and ST-2 reel.', '', ''),
('open-rooted-photo', 'desk', 'open', 'A Rooted Together Bible study table photo.', '', ''),
('open-review-releases', 'desk', 'open', 'Media releases for reviewers Derrick R. and Steve H. Needed before their reviews are used.', '', 'pin-ethan-story'),
('open-chart-photos', 'desk', 'open', 'Check charts for signed media releases for the Jan 19 and Dec 22 adjustment photos.', '', ''),
('open-rooted-teams', 'desk', 'open', 'Rooted Together: is there a Teams (online) option, and what is the week 3 reading?', '', ''),
('open-insight-wording', 'desk', 'open', 'INSiGHT scan wording for the conversion graphic. Left off the graphic until confirmed.', '', ''),
('open-gina-clips', 'gina', 'open', 'Talking clips to film for the Jan–Feb posts.', 'https://www.canva.com/folder/FAHd6u9k65k', '')
on conflict ("id") do nothing;
