-- Recall and reactivation are handled by the bots.
delete from "DeskTodo"
where "id" = 'loom-recall'
   or "title" = 'Record a Loom for the new SOP: Recall and Reactivation';

update "DeskTodo" set "sortOrder" = 1 where "id" = 'loom-new-patient';
update "DeskTodo" set "sortOrder" = 2 where "id" = 'loom-autopay';
update "DeskTodo" set "sortOrder" = 3 where "id" = 'loom-patient-texts';
update "DeskTodo" set "sortOrder" = 4 where "id" = 'loom-chirohd-schedule';
update "DeskTodo" set "sortOrder" = 5 where "id" = 'desk-ask-brittany-insurance';
