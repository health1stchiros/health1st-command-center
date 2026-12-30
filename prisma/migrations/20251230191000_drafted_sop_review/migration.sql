update "SopItem"
set
  "status" = 'drafted_review',
  "note" = 'Drafted 12/30 by Team Training; open questions for Raquel/Brittany',
  "done" = false
where "id" in ('sop-nightly-handoff', 'sop-2027-rates', 'sop-medicare-abn');
