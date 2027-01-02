update "ReviewItem"
set
  "currentStatus" = 'needs_review',
  "approvedAt" = null,
  "scheduleError" = null,
  "scheduledFor" = null,
  "scheduledPlatforms" = null,
  "ghlPostIds" = null,
  "progress" = null,
  "progressNote" = null,
  "updatedAt" = current_timestamp
where "postKey" = 'pin-about-us'
  and "currentStatus" in ('approved', 'scheduled');
