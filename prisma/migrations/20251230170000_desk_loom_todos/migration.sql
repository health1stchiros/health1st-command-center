create table if not exists "DeskTodo" (
  "id" text not null,
  "title" text not null,
  "note" text,
  "link" text not null,
  "done" boolean not null default false,
  "sortOrder" integer not null,
  "createdAt" timestamp(3) not null default current_timestamp,
  constraint "DeskTodo_pkey" primary key ("id")
);

create unique index if not exists "DeskTodo_title_key" on "DeskTodo"("title");

insert into "DeskTodo" ("id", "title", "note", "link", "done", "sortOrder") values
  ('loom-opening-office', 'Record a Loom for the new SOP: Opening the Office', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 1),
  ('loom-closing-stats', 'Record a Loom for the new SOP: Closing and Daily Statistics', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 2),
  ('loom-new-patient', 'Record a Loom for the new SOP: New Patient Process (Adult, Peds, Prenatal)', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 3),
  ('loom-autopay', 'Record a Loom for the new SOP: Autopay (5th and 20th)', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 4),
  ('loom-recall', 'Record a Loom for the new SOP: Recall and Reactivation', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 5),
  ('loom-patient-texts', 'Record a Loom for the new SOP: Patient Texts and Cancellation Emails', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 6),
  ('loom-chirohd-schedule', 'Record a Loom for the new SOP: Scheduling and Editing Appointments in ChiroHD', 'The old Loom is outdated, so re-record it.', 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 7),
  ('loom-newsletter-ghl', 'Record a Loom for the new SOP: Newsletter Sign-Up (GHL)', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 8),
  ('loom-insurance', 'Record a Loom for the new SOP: Insurance Verification for New Patients', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 9)
on conflict ("id") do nothing;
