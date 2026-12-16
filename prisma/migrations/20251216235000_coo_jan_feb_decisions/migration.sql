-- Team Office COO decisions for the Jan–Feb social drafts.
-- The photo-release and reviewer-release open items are widened in place.

update "DecisionPrompt"
set
  "kind" = 'short',
  "title" = 'Patient photo releases',
  "prompt" = 'Check charts for signed media releases for the Jan 19 and Dec 22 adjustment photos, Dec 26 slide 1 and Jan 19 (same patient on the table), and the Jan 7 infant photo.',
  "createdAt" = timestamp '2026-12-16 23:50:03'
where "id" = 'open-chart-photos';

update "DecisionPrompt"
set
  "kind" = 'short',
  "title" = 'Reviews from Derrick R. and Steve H.',
  "prompt" = 'Are releases on file, and is it OK to use reviews that are 7–9 years old? Needed before their reviews are used.',
  "createdAt" = timestamp '2026-12-16 23:50:06'
where "id" = 'open-review-releases';

insert into "DecisionPrompt" ("id", "audience", "kind", "title", "prompt", "linkedKeys", "createdAt") values
(
  'decide-mlk-day',
  'desk',
  'short',
  'Open on Mon Jan 18 (MLK Day)?',
  'Is the clinic open Monday, January 18? Four posts go out that day, and one says to call.',
  '',
  timestamp '2026-12-16 23:50:01'
),
(
  'decide-holiday-hours',
  'desk',
  'short',
  'Holiday hours, Dec 26 – Jan 1',
  'What are the holiday hours December 26 through January 1? Foundations posts say "call the office".',
  '',
  timestamp '2026-12-16 23:50:02'
),
(
  'decide-reset-handout',
  'desk',
  'short',
  'One-page reset handout',
  'Does the "one-page reset / habit starter" handout exist, and who sends it when someone DMs for it? About 14 posts offer it.',
  '',
  timestamp '2026-12-16 23:50:04'
),
(
  'decide-herscan',
  'desk',
  'short',
  'HerScan',
  'Did the HerScan event happen, and has HerScan approved the wording and photos?',
  '',
  timestamp '2026-12-16 23:50:05'
),
(
  'decide-weeks-lead',
  'gina',
  'short',
  'Dr. Gina leads Weeks 2 and 3',
  'Confirm the line "Dr. Gina leads Weeks 2 and 3" (Dec 26 post, slide 3).',
  '',
  timestamp '2026-12-16 23:50:07'
)
on conflict ("id") do nothing;
