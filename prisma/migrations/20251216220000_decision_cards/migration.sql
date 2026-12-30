create table "DecisionPrompt" (
  "id" text primary key,
  "audience" text not null,
  "kind" text not null,
  "title" text not null,
  "prompt" text not null,
  "linkedKeys" text not null,
  "answer" text,
  "notes" text,
  "status" text not null default 'open',
  "createdAt" timestamp(3) not null default current_timestamp
);

insert into "DecisionPrompt" ("id", "audience", "kind", "title", "prompt", "linkedKeys") values
(
  'decide-self-pay',
  'gina',
  'yes_no',
  '$149 self-pay offer',
  'Exclude insurance, Medicare, auto and work-comp patients? If yes, this line is added to pin 3: Self-pay only; not available with insurance, Medicare, auto or work-comp claims.',
  'pin-how-to-work'
),
(
  'decide-249',
  'gina',
  'yes_no',
  'Confirm the $249 value',
  'Is $249 the real regular charge for the consult, exam and INSiGHT scans?',
  'pin-how-to-work'
),
(
  'decide-ethan-consent',
  'gina',
  'yes_no',
  'Written consent for Ethan''s story and photo',
  'Do you have written consent from you as parent, and from Ethan?',
  'pin-ethan-story'
),
(
  'decide-gina-line',
  'gina',
  'answer',
  'Your line for the About caption',
  'Write your own line for the About Dr. Gina caption, or delete the placeholder.',
  'pin-about-us'
),
(
  'decide-website-claim',
  'gina',
  'answer',
  'Website wording about Ethan',
  'FYI: the our-team page says chiropractic healed Ethan''s asthma and he no longer needs an inhaler. That is a health-outcome claim. Consider softening that website wording. This card does not change the website.',
  'pin-ethan-story'
),
(
  'decide-releases',
  'desk',
  'yes_no',
  'Signed media releases',
  'Are signed media releases on file for the patients in pin 1 slides 1 and 3, and pin 3 slides 1, 2, 3 and 5?',
  'pin-about-us,pin-how-to-work'
),
(
  'decide-adjustment',
  'desk',
  'choice',
  'Same-day first adjustment',
  'A same-day first adjustment is billed separately. Mention it in pin 3, or leave it to the front desk?',
  'pin-how-to-work'
),
(
  'decide-photos',
  'desk',
  'answer',
  'Photos needed in Canva',
  'Upload to Canva: Dr. Gina with Ethan and Eliana, or at HYROX with her daughter; Dr. Gina outdoors or a Texas photo; Ethan running or with Dr. Gina, with his OK; a recent portrait of Dr. Gina. Note what is in.',
  'pin-about-us,pin-ethan-story'
)
on conflict ("id") do nothing;

update "ReviewItem"
set "badges" = replace("badges", 'Brand check pending (COO)', 'Brand check: changes requested'),
    "updatedAt" = current_timestamp
where "postKey" in ('pin-about-us', 'pin-ethan-story', 'pin-how-to-work');
