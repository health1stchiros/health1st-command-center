-- Keep Raquel's to-do list to the six items she asked for.
delete from "DeskTodo"
where "id" in (
    'loom-opening-office',
    'loom-closing-stats',
    'loom-newsletter-ghl',
    'loom-insurance'
  )
  or "title" in (
    'Record a Loom for the new SOP: Opening the Office',
    'Record a Loom for the new SOP: Closing and Daily Statistics',
    'Record a Loom for the new SOP: Newsletter Sign-Up (GHL)',
    'Record a Loom for the new SOP: Insurance Verification for New Patients'
  );

insert into "DeskTodo" ("id", "title", "note", "link", "done", "sortOrder") values
  ('desk-ask-brittany-insurance', 'Ask Brittany about the insurance verification SOP and Loom', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 6)
on conflict ("id") do nothing;

update "DeskTodo" set "sortOrder" = 1 where "id" = 'loom-new-patient';
update "DeskTodo" set "sortOrder" = 2 where "id" = 'loom-autopay';
update "DeskTodo" set "sortOrder" = 3 where "id" = 'loom-recall';
update "DeskTodo" set "sortOrder" = 4 where "id" = 'loom-patient-texts';
update "DeskTodo" set "sortOrder" = 5 where "id" = 'loom-chirohd-schedule';
update "DeskTodo" set "sortOrder" = 6 where "id" = 'desk-ask-brittany-insurance';
