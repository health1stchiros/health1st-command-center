-- Foundations offer decision, and one more line on the existing photo-release card.

update "DecisionPrompt"
set "prompt" = 'Check charts for signed media releases for the Jan 19 and Dec 22 adjustment photos, Dec 26 slide 1 and Jan 19 (same patient on the table), and the Jan 7 infant photo. Dec 22 cover photo (Canva MAGhoVXo3wQ): release on file, or use a different photo?'
where "id" = 'open-chart-photos';

insert into "DecisionPrompt" ("id", "audience", "kind", "title", "prompt", "linkedKeys", "createdAt") values
(
  'decide-foundations-panel',
  'desk',
  'short',
  'Foundations offer',
  'Is "An annual health panel / lab panel is included" approved to say in posts? It''s held off the Week 1 designs until you say yes.',
  '',
  timestamp '2026-12-16 23:51:00'
)
on conflict ("id") do nothing;
