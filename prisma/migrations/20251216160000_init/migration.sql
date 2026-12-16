-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewItem" (
    "id" TEXT NOT NULL,
    "postKey" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "itemType" TEXT NOT NULL DEFAULT 'post',
    "title" TEXT NOT NULL,
    "plannedDate" TEXT,
    "plannedTimeCt" TEXT,
    "series" TEXT,
    "format" TEXT,
    "platforms" TEXT NOT NULL DEFAULT '[]',
    "hook" TEXT,
    "caption" TEXT,
    "script" TEXT,
    "notes" TEXT,
    "optionsJson" TEXT NOT NULL DEFAULT '[]',
    "currentStatus" TEXT NOT NULL DEFAULT 'needs_review',
    "destination" TEXT,
    "originalTakeUrl" TEXT,
    "needsVoiceover" BOOLEAN NOT NULL DEFAULT false,
    "voiceoverNote" TEXT,
    "voiceoverScript" TEXT,
    "ownerAgent" TEXT,
    "assignee" TEXT,
    "previewUrl" TEXT,
    "mediaJson" TEXT NOT NULL DEFAULT '[]',
    "missingReason" TEXT,
    "incomplete" BOOLEAN NOT NULL DEFAULT false,
    "progress" TEXT,
    "progressNote" TEXT,
    "scheduledFor" TEXT,
    "link" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "complianceHold" BOOLEAN NOT NULL DEFAULT false,
    "teamUpdated" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" TIMESTAMP(3),
    "editNote" TEXT,
    "chosenOption" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Decision" (
    "id" TEXT NOT NULL,
    "postKey" TEXT NOT NULL,
    "title" TEXT,
    "decision" TEXT NOT NULL,
    "editNote" TEXT,
    "destination" TEXT,
    "chosenOption" TEXT,
    "ownerAgent" TEXT,
    "itemType" TEXT,
    "itemVersion" INTEGER,
    "actorName" TEXT,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedResult" TEXT,
    "pushError" TEXT,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeekStat" (
    "id" TEXT NOT NULL,
    "weekStart" TEXT NOT NULL,
    "visits" INTEGER,
    "newPatients" INTEGER,
    "reactivations" INTEGER,
    "collectionsCents" INTEGER,
    "collectionsGoalCents" INTEGER,
    "note" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeekStat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "target" DOUBLE PRECISION NOT NULL,
    "deadline" TEXT,
    "startDate" TEXT,
    "startValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "manualCurrent" DOUBLE PRECISION,
    "statSource" TEXT,
    "window" TEXT NOT NULL DEFAULT 'month',
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Milestone" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "targetCount" INTEGER NOT NULL,
    "manualCount" INTEGER,
    "statSource" TEXT,
    "year" INTEGER NOT NULL,
    "celebrated" BOOLEAN NOT NULL DEFAULT false,
    "celebratedAt" TIMESTAMP(3),
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Idea" (
    "id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Idea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Briefing" (
    "id" TEXT NOT NULL DEFAULT 'latest',
    "date" TEXT NOT NULL,
    "priorities" TEXT NOT NULL,
    "sections" TEXT NOT NULL,
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Briefing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewItem_postKey_key" ON "ReviewItem"("postKey");

-- CreateIndex
CREATE INDEX "ReviewItem_currentStatus_idx" ON "ReviewItem"("currentStatus");

-- CreateIndex
CREATE INDEX "ReviewItem_plannedDate_idx" ON "ReviewItem"("plannedDate");

-- CreateIndex
CREATE INDEX "Decision_postKey_idx" ON "Decision"("postKey");

-- CreateIndex
CREATE INDEX "Decision_decidedAt_idx" ON "Decision"("decidedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WeekStat_weekStart_key" ON "WeekStat"("weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "Goal_key_key" ON "Goal"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Milestone_key_key" ON "Milestone"("key");

