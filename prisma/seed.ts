import { PrismaClient } from "@prisma/client";
import { safeLink } from "../lib/links";
import { addIsoDays, todayChicago } from "../lib/time";

const prisma = new PrismaClient();

async function main() {
  await prisma.decision.deleteMany();
  await prisma.reviewItem.deleteMany({ where: { postKey: { startsWith: "api-" } } });
  await prisma.weekStat.deleteMany();
  const today = todayChicago();
  const day = (offset: number) => addIsoDays(today, offset);
  const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
  const halfHourAgo = new Date(Date.now() - 30 * 60 * 1000);

  const items = [
    {
      postKey: "sample-first-visit",
      itemType: "post",
      title: "What a first visit looks like",
      plannedDate: day(1),
      plannedTimeCt: "07:30",
      format: "reel",
      platforms: ["instagram", "facebook", "tiktok"],
      hook: "New around Inver Grove Heights?",
      caption:
        "Sample caption. Health 1st Chiropractic & Wellness Center is at 2922 Upper 55th St E. A first visit is a conversation and an exam with Dr. Gina. Call 651-455-5463 to schedule. This is placeholder copy, not a promise of results.",
      script:
        "Sample script. Name the clinic, the address, and how to book. Do not tell a patient story and do not promise an outcome.",
      notes: "Sample item so the team can practice Approve. Replace it with the clinic's own post.",
      assignee: "Social coordinator",
      ownerAgent: "Social coordinator",
      destination: "post",
      currentStatus: "needs_review",
    },
    {
      postKey: "sample-desk-day",
      itemType: "post",
      title: "Move breaks for desk days",
      plannedDate: day(1),
      plannedTimeCt: "12:30",
      format: "reel",
      platforms: ["instagram", "facebook", "tiktok"],
      hook: "Desk day?",
      caption:
        "Sample caption. Short movement breaks can be part of an ordinary workday. This is general information, not personal medical advice. Health 1st, Inver Grove Heights.",
      notes: "Sample item so the team can practice Deny.",
      assignee: "Social coordinator",
      ownerAgent: "Social coordinator",
      destination: "post",
      currentStatus: "needs_review",
    },
    {
      postKey: "sample-hours-story",
      itemType: "post",
      title: "Office hours and how to find us",
      plannedDate: day(2),
      plannedTimeCt: "19:30",
      format: "story",
      platforms: ["instagram", "facebook"],
      hook: "Looking for the office?",
      caption:
        "Sample story. 2922 Upper 55th St E, Inver Grove Heights, MN 55076. Call 651-455-5463. Instagram @health1stchirosmn.",
      notes: "Sample item so the team can practice Suggest edit.",
      assignee: "Front desk",
      ownerAgent: "Social coordinator",
      destination: "post",
      currentStatus: "needs_review",
    },
    {
      postKey: "sample-foundations",
      itemType: "post",
      title: "Foundations of Health mention",
      plannedDate: day(3),
      plannedTimeCt: "07:30",
      format: "reel",
      platforms: ["instagram", "facebook"],
      hook: "A class Dr. Gina points people to",
      caption:
        "Sample only. Do not schedule until the clinic signs off. Any Foundations of Health mention uses Dr. Gina's link. Clinic posts keep the Health 1st name, voice, and photos.",
      notes: "Needs clinic compliance sign-off before this can go on the calendar.",
      link: "https://holyistichealing.com/foundations?ref=gina&utm_source=gina&utm_medium=social&utm_campaign=foundations-w27",
      assignee: "Raquel Diehl",
      ownerAgent: "Social coordinator",
      destination: "post",
      complianceHold: true,
      currentStatus: "needs_review",
    },
    {
      postKey: "sample-updated-reminder",
      itemType: "post",
      title: "Updated new-patient reminder",
      version: 2,
      plannedDate: day(4),
      plannedTimeCt: "12:30",
      format: "single",
      platforms: ["instagram", "facebook"],
      hook: "First visit at Health 1st",
      caption: "Sample. The team revised this after an edit note. It is placeholder copy.",
      notes: "Sample of an item that came back after an edit.",
      editNote: "Make the hook name the clinic.",
      teamUpdated: true,
      assignee: "Social coordinator",
      ownerAgent: "Social coordinator",
      destination: "post",
      currentStatus: "needs_review",
    },
    {
      postKey: "sample-question-slot",
      itemType: "question",
      title: "Which posting window should we use for new-patient reminders?",
      caption: "Sample question. No patient details. Pick the window the front desk can support.",
      optionsJson: JSON.stringify(["Morning, 7:30 AM CT", "Midday, 12:30 PM CT", "Evening, 7:30 PM CT"]),
      ownerAgent: "Coordinator",
      assignee: "Raquel Diehl",
      currentStatus: "needs_review",
    },
    {
      postKey: "sample-todo-sticker",
      itemType: "todo",
      title: "Add link stickers to this week's stories",
      notes:
        "Sample to-do. In the Instagram app, add a sticker only after the clinic confirms the link. Mark done when the stickers are on. This is not a publish approval.",
      assignee: "Raquel Diehl",
      ownerAgent: "Social coordinator",
      currentStatus: "needs_review",
    },
    {
      postKey: "sample-meet-gina",
      itemType: "post",
      title: "Meet Dr. Gina",
      plannedDate: day(-1),
      plannedTimeCt: "07:30",
      format: "reel",
      platforms: ["instagram", "facebook"],
      hook: "Meet Dr. Gina",
      caption:
        "Sample intro. Dr. Virginia Rivas-Castro (Dr. Gina) sees patients at Health 1st. The clinic still needs to provide her bio. Do not post this sample.",
      notes: "Sample approved item left waiting so Today can show it.",
      assignee: "Social coordinator",
      ownerAgent: "Social coordinator",
      destination: "post",
      currentStatus: "approved",
      progress: "approved",
      approvedAt: threeHoursAgo,
    },
    {
      postKey: "sample-community",
      itemType: "post",
      title: "Community spotlight placeholder",
      plannedDate: day(0),
      plannedTimeCt: "12:30",
      format: "reel",
      platforms: ["instagram", "facebook"],
      caption: "Sample. A community post needs a real photo and a caption from the clinic. None is on file yet.",
      needsVoiceover: true,
      voiceoverScript: "Sample voiceover. We are Health 1st in Inver Grove Heights. Call 651-455-5463.",
      assignee: "Social coordinator",
      ownerAgent: "Social coordinator",
      destination: "post",
      currentStatus: "approved",
      progress: "in_progress",
      progressNote: "Editing now",
      approvedAt: halfHourAgo,
    },
    {
      postKey: "sample-denied-claim",
      itemType: "post",
      title: "Guaranteed pain-free week",
      plannedDate: day(-2),
      plannedTimeCt: "19:30",
      format: "single",
      platforms: ["instagram", "facebook"],
      caption: "Sample of a post that should stay denied. It promises a result. Health 1st does not run cure or guarantee claims.",
      assignee: "Social coordinator",
      ownerAgent: "Social coordinator",
      currentStatus: "denied",
    },
    {
      postKey: "sample-building-services",
      itemType: "post",
      title: "Services carousel",
      plannedDate: day(5),
      plannedTimeCt: "07:30",
      format: "carousel",
      platforms: ["instagram", "facebook"],
      caption: "Sample carousel. The service list is not confirmed, and a slide is missing.",
      incomplete: true,
      missingReason: "slide 3 missing",
      assignee: "Social coordinator",
      ownerAgent: "Social coordinator",
      currentStatus: "needs_review",
    },
  ];

  for (const item of items) {
    const data = {
      version: item.version ?? 1,
      itemType: item.itemType,
      title: item.title,
      plannedDate: item.plannedDate ?? null,
      plannedTimeCt: item.plannedTimeCt ?? null,
      format: item.format ?? null,
      platforms: JSON.stringify(item.platforms ?? []),
      hook: item.hook ?? null,
      caption: item.caption ?? null,
      script: "script" in item ? item.script : null,
      notes: item.notes ?? null,
      optionsJson: item.optionsJson ?? "[]",
      currentStatus: item.currentStatus,
      destination: item.destination ?? null,
      needsVoiceover: item.needsVoiceover ?? false,
      voiceoverScript: item.voiceoverScript ?? null,
      ownerAgent: item.ownerAgent ?? null,
      assignee: item.assignee ?? null,
      link: safeLink(item.link),
      missingReason: item.missingReason ?? null,
      incomplete: item.incomplete ?? false,
      progress: item.progress ?? null,
      progressNote: item.progressNote ?? null,
      isSample: true,
      complianceHold: item.complianceHold ?? false,
      teamUpdated: item.teamUpdated ?? false,
      approvedAt: item.approvedAt ?? null,
      editNote: item.editNote ?? null,
      chosenOption: null,
    };
    await prisma.reviewItem.upsert({
      where: { postKey: item.postKey },
      create: { postKey: item.postKey, ...data },
      update: data,
    });
  }

  const weeks = [
    {
      weekStart: "2026-12-01",
      visits: 70,
      newPatients: 5,
      reactivations: 2,
      collectionsCents: 1_200_000,
      collectionsGoalCents: 2_000_000,
    },
    {
      weekStart: "2026-12-07",
      visits: 80,
      newPatients: 8,
      reactivations: 1,
      collectionsCents: 1_500_000,
      collectionsGoalCents: 2_000_000,
    },
  ];
  for (const week of weeks) {
    await prisma.weekStat.upsert({
      where: { weekStart: week.weekStart },
      create: { ...week, isSample: true, note: "Sample totals for the layout. Not the clinic's books.", updatedBy: "Sample" },
      update: { ...week, isSample: true, note: "Sample totals for the layout. Not the clinic's books.", updatedBy: "Sample" },
    });
  }

  const goals = [
    {
      key: "collections-month",
      title: "Sample: collections this month",
      unit: "USD",
      target: 80000,
      statSource: "collections",
      window: "month",
    },
    {
      key: "visits-month",
      title: "Sample: patient visits this month",
      unit: "visits",
      target: 280,
      statSource: "visits",
      window: "month",
    },
    {
      key: "new-patients-quarter",
      title: "Sample: new patients this quarter",
      unit: "patients",
      target: 40,
      statSource: "new_patients",
      window: "quarter",
    },
    {
      key: "reactivations-quarter",
      title: "Sample: reactivations this quarter",
      unit: "patients",
      target: 12,
      statSource: "reactivations",
      window: "quarter",
    },
  ];
  for (const goal of goals) {
    await prisma.goal.upsert({
      where: { key: goal.key },
      create: { ...goal, startValue: 0, status: "proposed", isSample: true },
      update: { ...goal, startValue: 0, status: "proposed", isSample: true, manualCurrent: null, deadline: null },
    });
  }

  const milestones = [
    {
      key: "new-patients-100",
      title: "Sample: 100th new patient this year",
      targetCount: 100,
      statSource: "new_patients",
      year: 2026,
      note: "A count only. No patient name is stored.",
    },
    {
      key: "visits-100",
      title: "Sample: 100 visits this year",
      targetCount: 100,
      statSource: "visits",
      year: 2026,
      note: "Sample celebration threshold. Replace the number with the clinic's own milestone.",
    },
  ];
  for (const milestone of milestones) {
    await prisma.milestone.upsert({
      where: { key: milestone.key },
      create: { ...milestone, isSample: true, celebrated: false },
      update: { ...milestone, isSample: true, celebrated: false, celebratedAt: null, manualCount: null },
    });
  }

  const ideas = [
    "Sample idea: a 20-second office tour from the front door to the front desk.",
    "Sample idea: how to call or book, with the address on screen. No patient story.",
  ];
  await prisma.idea.deleteMany({ where: { isSample: true } });
  await prisma.idea.createMany({ data: ideas.map((text) => ({ text, isSample: true })) });

  await prisma.briefing.upsert({
    where: { id: "latest" },
    create: {
      id: "latest",
      date: today,
      isSample: true,
      priorities: JSON.stringify([
        { text: "Review the sample first-visit post", url: "/inbox?item=sample-first-visit" },
        { text: "Enter this week's visit and collections totals", url: "/grow" },
        { text: "Replace the sample money goals with the clinic's numbers", url: "/grow" },
      ]),
      sections: JSON.stringify([
        {
          title: "This week's queue",
          body: "Sample plan. Posts are placeholders until the clinic sends real copy, photos, and a posting pace. Nothing here is scheduled.",
        },
        {
          title: "Who is doing what",
          body: "Raquel approves posts for now. The social coordinator drafts and edits. Front desk handles story stickers and the phone number on screen. Dr. Gina appears on camera only when the clinic schedules it.",
        },
        {
          title: "Compliance hold",
          body: "Do not post patient photos, stories, or testimonials without written consent. Do not promise results. The Foundations of Health mention stays on hold until the clinic signs off, and it can use only Dr. Gina's link.",
        },
      ]),
    },
    update: {
      date: today,
      isSample: true,
      priorities: JSON.stringify([
        { text: "Review the sample first-visit post", url: "/inbox?item=sample-first-visit" },
        { text: "Enter this week's visit and collections totals", url: "/grow" },
        { text: "Replace the sample money goals with the clinic's numbers", url: "/grow" },
      ]),
      sections: JSON.stringify([
        {
          title: "This week's queue",
          body: "Sample plan. Posts are placeholders until the clinic sends real copy, photos, and a posting pace. Nothing here is scheduled.",
        },
        {
          title: "Who is doing what",
          body: "Raquel approves posts for now. The social coordinator drafts and edits. Front desk handles story stickers and the phone number on screen. Dr. Gina appears on camera only when the clinic schedules it.",
        },
        {
          title: "Compliance hold",
          body: "Do not post patient photos, stories, or testimonials without written consent. Do not promise results. The Foundations of Health mention stays on hold until the clinic signs off, and it can use only Dr. Gina's link.",
        },
      ]),
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
