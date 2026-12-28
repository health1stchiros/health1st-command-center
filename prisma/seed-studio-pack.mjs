import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pack = JSON.parse(readFileSync(path.join(root, "prisma/recording-studio-pack-dec28.json"), "utf8"));

export async function seedStudioPack(client) {
  await client.query(`delete from "StudioReel" where "reelKey" like 'reel-%'`);
  await client.query(`delete from "StudioShot" where "shotKey" like 'shot-%'`);
  await client.query(`delete from "GinaTask" where "kind" = 'film' and "reelKey" like 'reel-%' and "status" = 'needs_gina'`);
  await client.query(`delete from "StudioIdea" where "id" like 'ft-%' or "id" like 'photo-%' or "id" like 'idea-%'`);

  let order = 1;
  for (const reel of pack.talkingReelScripts) {
    const notes = JSON.stringify({
      durationSeconds: reel.durationSeconds,
      visualHook: reel.visualHook0to2s,
      verbalHook: reel.verbalHook0to2s,
      onScreenText: reel.onScreenText,
      deliveryNotes: reel.deliveryNotes,
      shareAndSave: reel.shareAndSaveTrigger,
      cta: reel.fallbackCta,
      keyword: reel.proposedGhlKeyword,
      compliance: reel.complianceNotes,
    });
    await client.query(
      `insert into "StudioReel" ("id", "reelKey", "title", "script", "notes", "sortOrder")
       values ($1, $1, $2, $3, $4, $5)
       on conflict ("reelKey") do update set
         "title" = excluded."title",
         "script" = excluded."script",
         "notes" = excluded."notes",
         "sortOrder" = excluded."sortOrder"`,
      [reel.id, reel.title, reel.teleprompterScript, notes, order],
    );
    await client.query(
      `insert into "GinaTask" ("id", "taskKey", "kind", "title", "script", "reelKey", "status")
       values ($1, $1, 'film', $2, $3, $4, 'needs_gina')
       on conflict ("taskKey") do update set
         "title" = excluded."title",
         "script" = excluded."script",
         "reelKey" = excluded."reelKey"
       where "GinaTask"."status" = 'needs_gina'`,
      [`film-${reel.id}`, reel.title, reel.teleprompterScript, reel.id],
    );
    order += 1;
  }

  for (const trend of pack.filmTogetherTrends) {
    const body = JSON.stringify({
      who: trend.whoIsOnCamera,
      hook: trend.hook0to2s,
      example: trend.viralExampleUrl,
      script: trend.duoScript,
      beats: trend.onScreenText,
      notes: [...(trend.shotPlan || []), trend.audioSuggestion, trend.complianceNotes].filter(Boolean).join("\n"),
    });
    await client.query(
      `insert into "StudioIdea" ("id", "bank", "title", "body")
       values ($1, 'film-together', $2, $3)
       on conflict ("id") do update set "title" = excluded."title", "body" = excluded."body", "bank" = 'film-together'`,
      [trend.id, trend.title, body],
    );
  }

  for (const photo of pack.personalPhotoPrompts) {
    const body = JSON.stringify({
      prompt: photo.promptForDrGina,
      why: photo.whyItConverts,
      tips: photo.framingAndLightingTips,
      checklist: photo.backgroundChecklist,
      use: photo.suggestedPostUse,
    });
    await client.query(
      `insert into "StudioIdea" ("id", "bank", "title", "body")
       values ($1, 'photo', $2, $3)
       on conflict ("id") do update set "title" = excluded."title", "body" = excluded."body", "bank" = 'photo'`,
      [photo.id, photo.title, body],
    );
  }
}
