create table if not exists "SopItem" (
  "id" text not null,
  "name" text not null,
  "status" text not null,
  "loomBadge" text,
  "note" text,
  "done" boolean not null default false,
  "sortOrder" integer not null,
  "createdAt" timestamp(3) not null default current_timestamp,
  constraint "SopItem_pkey" primary key ("id")
);

create unique index if not exists "SopItem_name_key" on "SopItem"("name");

insert into "SopItem" ("id", "name", "status", "loomBadge", "note", "done", "sortOrder") values
  ('sop-opening', 'Opening the Office', 'written_review', null, 'No Loom.', false, 1),
  ('sop-closing-stats', 'Closing and Daily Statistics', 'written_review', null, 'No Loom.', false, 2),
  ('sop-new-patient', 'New Patient Process - Adult, Peds, Prenatal', 'written_review', 'LOOM', null, false, 3),
  ('sop-autopay', '5th and 20th Autopayments', 'written_review', 'LOOM', null, false, 4),
  ('sop-recall', 'Recall and Reactivation', 'written_review', null, 'No Loom. Bots run it. Staff add to REACT only after talking to the patient.', false, 5),
  ('sop-patient-texts', 'Patient Texts and Cancellation Emails', 'written_review', 'LOOM', null, false, 6),
  ('sop-chirohd', 'Scheduling and Editing Appointments in ChiroHD', 'written_review', 'LOOM re-record', null, false, 7),
  ('sop-newsletter', 'Newsletter Sign-Up', 'written_review', null, 'No Loom. Bots handle it.', false, 8),
  ('sop-insurance', 'Insurance Verification for New Patients', 'written_review', null, 'Review with Brittany.', false, 9),
  ('sop-special-hours', 'Special Office Hours note', 'written_review', 'Loom exists', null, false, 10),
  ('sop-sked-tags', 'SKED Tags', 'update_in_progress', null, 'Add the automatic NP/PI/WC tags. Bulk texts need Raquel''s approved wording.', false, 11),
  ('sop-snapshots', 'Snapshots', 'update_in_progress', null, 'Add the -GB bot alerts note.', false, 12),
  ('sop-attaching-forms', 'Attaching Forms', 'update_in_progress', null, 'Add the 24-hour paperwork check.', false, 13),
  ('sop-bestie-week', 'Bestie Week', 'update_in_progress', null, 'Needs the 2027 terms from Raquel.', false, 14),
  ('sop-front-desk-packet', 'Front Desk Operations Packet', 'update_in_progress', null, 'Daily, weekly, and monthly task list once owners are confirmed.', false, 15),
  ('sop-bots', 'Working with the bots', 'not_started', null, null, false, 16),
  ('sop-nightly-handoff', 'Nightly closing check and Nightly Handoff email', 'drafted_review', null, 'Drafted 12/30 by Team Training; open questions for Raquel/Brittany', false, 17),
  ('sop-2027-rates', '2027 rates and fee schedule', 'drafted_review', null, 'Drafted 12/30 by Team Training; open questions for Raquel/Brittany', false, 18),
  ('sop-medicare-abn', 'Medicare and ABN', 'drafted_review', null, 'Drafted 12/30 by Team Training; open questions for Raquel/Brittany', false, 19),
  ('sop-eobs', 'Insurance payment posting, PI & Work Comp, reading EOBs', 'not_started', null, 'Brittany.', false, 20),
  ('sop-fortis', 'Fortis payments and card on file', 'not_started', null, null, false, 21),
  ('sop-fee-slip', 'Fee Slip, Daily Log and EOD charge corrections', 'not_started', null, null, false, 22),
  ('sop-reschedule', 'Rescheduling, block scheduling, new patient in ChiroHD', 'not_started', null, null, false, 23),
  ('sop-phone-scripts', 'Phone scripts / NP call script, Consult and CLA set-up', 'not_started', null, null, false, 24),
  ('sop-office-tour', 'Office tour, Day 1 education, NP Flow guide', 'not_started', null, null, false, 25),
  ('sop-scans', 'Tech CA scans and SoftWave', 'not_started', null, null, false, 26),
  ('sop-mass-text', 'Mass text and email (SKED vs GHL rules)', 'not_started', null, null, false, 27)
on conflict ("id") do nothing;
