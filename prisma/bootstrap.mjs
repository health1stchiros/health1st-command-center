import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));

function projectRoot() {
  const candidates = [path.resolve(here, ".."), process.cwd(), path.resolve(process.cwd(), "..")];
  for (const dir of candidates) {
    if (existsSync(path.join(dir, "prisma/migrations")) && existsSync(path.join(dir, "package.json"))) return dir;
  }
  return path.resolve(here, "..");
}

function databaseUrl() {
  return process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim() || "";
}

function safeError(error) {
  const message = error instanceof Error ? error.message : "database bootstrap failed";
  return message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://redacted");
}

export async function bootstrap() {
  const url = databaseUrl();
  if (!url.startsWith("postgres")) {
    console.log("bootstrap: no database url, skipping");
    return;
  }

  const root = projectRoot();
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("set lock_timeout = '60s'");
    await client.query("select pg_advisory_lock(7272741)");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set((await client.query("select name from schema_migrations")).rows.map((row) => row.name));
    const migrationsDir = path.join(root, "prisma/migrations");
    const folders = (await readdir(migrationsDir, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    const core = await client.query(`
      select
        to_regclass('public."Goal"') as goal,
        to_regclass('public."ReviewItem"') as review,
        to_regclass('public."Decision"') as decision
    `);
    const applied = new Set(done);
    const init = folders.find((name) => name.endsWith("_init"));
    // Goal alone is not proof that the first migration ran. Decision is created
    // only there, and Inbox saves fail when that table is missing.
    if (init && core.rows[0]?.goal && core.rows[0]?.review && core.rows[0]?.decision && !applied.has(init)) {
      await client.query("insert into schema_migrations (name) values ($1) on conflict do nothing", [init]);
      applied.add(init);
      console.log(`bootstrap: ${init} already present`);
    }
    for (const name of folders) {
      if (applied.has(name)) continue;
      const sql = await readFile(path.join(migrationsDir, name, "migration.sql"), "utf8");
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query("insert into schema_migrations (name) values ($1)", [name]);
        await client.query("commit");
        console.log(`bootstrap: applied ${name}`);
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }

    const goals = await client.query(`select count(*)::int as n from "Goal"`);
    if (goals.rows[0].n === 0) seed(root);
    await ensureDecisionTable(client);
    await client.query(`
      insert into "Decision" ("id", "postKey", "title", "decision", "editNote", "itemType", "actorName", "decidedAt")
      select
        'unapprove-pin-about-us-20261231',
        'pin-about-us',
        '1. About Dr. Gina',
        'unapprove',
        'Moved back to the Inbox after an accidental approval. Content and media were kept.',
        'post',
        'Clinic team',
        current_timestamp
      where exists (
        select 1 from "ReviewItem"
        where "postKey" = 'pin-about-us' and "currentStatus" = 'needs_review'
      )
      and not exists (
        select 1 from "Decision" where "id" = 'unapprove-pin-about-us-20261231'
      )
    `);
    await ensureDashboardTables(client);
    const ready = await client.query(`
      select
        to_regclass('public."ReviewItem"') as review,
        to_regclass('public."Decision"') as decision,
        to_regclass('public."SopItem"') as sop
    `);
    if (!ready.rows[0]?.review || !ready.rows[0]?.decision || !ready.rows[0]?.sop) {
      throw new Error("database is missing a required table after startup");
    }
    await client.query(`alter table "StudioReel" add column if not exists "notes" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "scheduledPlatforms" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "ghlPostIds" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "scheduleError" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "scheduleReason" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "purpose" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "authorityAngle" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "offer" text`);
    await client.query(`alter table "ReviewItem" add column if not exists "needsFilming" boolean not null default false`);
    await client.query(`alter table "ReviewItem" add column if not exists "filmingBrief" text`);
    await client.query(`alter table "PostIdea" add column if not exists "kind" text not null default 'idea'`);
    await client.query(`alter table "PostIdea" add column if not exists "link" text`);
    await client.query(`alter table "PostIdea" add column if not exists "note" text`);
    await client.query(`
      create table if not exists "AppSetting" (
        "id" text not null,
        "value" text not null,
        "updatedAt" timestamp(3) not null default current_timestamp,
        constraint "AppSetting_pkey" primary key ("id")
      )
    `);
    const signing = await client.query(`select "id" from "AppSetting" where "id" = 'webhook-signing-secret'`);
    if (signing.rowCount === 0) {
      await client.query(`insert into "AppSetting" ("id", "value", "updatedAt") values ('webhook-signing-secret', $1, current_timestamp)`, [
        randomBytes(32).toString("hex"),
      ]);
    }
    const mediaSigning = await client.query(`select "id" from "AppSetting" where "id" = 'media-signing-secret'`);
    if (mediaSigning.rowCount === 0) {
      await client.query(`insert into "AppSetting" ("id", "value", "updatedAt") values ('media-signing-secret', $1, current_timestamp)`, [
        randomBytes(32).toString("hex"),
      ]);
    }
    const { applyInboxUpgrade } = await import("./apply-inbox-upgrade.mjs");
    await applyInboxUpgrade(client, root);
    const { importNewsletters } = await import("./import-newsletters.mjs");
    await importNewsletters(client, root);
    const { applyGoalsUpdate } = await import("./apply-goals-update.mjs");
    await applyGoalsUpdate(client, root);
    await client.query(`
      update "ReviewItem"
      set "scheduleError" = null
      where "scheduleError" like '%private key is not added%'
    `);
    await client.query(`
      create table if not exists "ServerError" (
        "id" text not null,
        "route" text not null,
        "method" text not null,
        "message" text not null,
        "stack" text not null,
        "createdAt" timestamp(3) not null default current_timestamp,
        constraint "ServerError_pkey" primary key ("id")
      )
    `);
    await client.query(`create index if not exists "ServerError_createdAt_idx" on "ServerError"("createdAt")`);
    await client.query(`
      create table if not exists "PostIdea" (
        "id" text not null,
        "body" text not null,
        "fromName" text not null,
        "status" text not null default 'new',
        "mediaMime" text,
        "mediaBytes" bytea,
        "createdAt" timestamp(3) not null default current_timestamp,
        "updatedAt" timestamp(3) not null default current_timestamp,
        constraint "PostIdea_pkey" primary key ("id")
      )
    `);
    await client.query(`create index if not exists "PostIdea_status_idx" on "PostIdea"("status")`);
    await client.query(`create index if not exists "PostIdea_createdAt_idx" on "PostIdea"("createdAt")`);
    await hideStoredBookingKeys(client);
    await runSeed("dec28", async () => {
      const { seedDec28 } = await import("./seed-dec28.mjs");
      await seedDec28(client);
    });
    await runSeed("studio pack", async () => {
      const { seedStudioPack } = await import("./seed-studio-pack.mjs");
      await seedStudioPack(client);
    });
    await runSeed("inbox media", async () => {
      const { seedInboxMedia } = await import("./seed-inbox-media.mjs");
      await seedInboxMedia(client);
    });
    console.log("bootstrap: dec 28 drafts, studio pack, and inbox media ready");
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    await client.end();
  }
}

async function ensureDecisionTable(client) {
  // Init is skipped when Goal already exists. Decision is only created in that
  // first migration, so a database that already had goals can be missing it.
  // Inbox saves write this table after updating the post.
  await client.query(`
    create table if not exists "Decision" (
      "id" text not null,
      "postKey" text not null,
      "title" text,
      "decision" text not null,
      "editNote" text,
      "destination" text,
      "chosenOption" text,
      "ownerAgent" text,
      "itemType" text,
      "itemVersion" integer,
      "actorName" text,
      "decidedAt" timestamp(3) not null default current_timestamp,
      "processedResult" text,
      "pushError" text,
      constraint "Decision_pkey" primary key ("id")
    )
  `);
  await client.query(`alter table "Decision" add column if not exists "title" text`);
  await client.query(`alter table "Decision" add column if not exists "editNote" text`);
  await client.query(`alter table "Decision" add column if not exists "destination" text`);
  await client.query(`alter table "Decision" add column if not exists "chosenOption" text`);
  await client.query(`alter table "Decision" add column if not exists "ownerAgent" text`);
  await client.query(`alter table "Decision" add column if not exists "itemType" text`);
  await client.query(`alter table "Decision" add column if not exists "itemVersion" integer`);
  await client.query(`alter table "Decision" add column if not exists "actorName" text`);
  await client.query(`alter table "Decision" add column if not exists "processedResult" text`);
  await client.query(`alter table "Decision" add column if not exists "pushError" text`);
  await client.query(`create index if not exists "Decision_postKey_idx" on "Decision"("postKey")`);
  await client.query(`create index if not exists "Decision_decidedAt_idx" on "Decision"("decidedAt")`);
}

async function ensureDashboardTables(client) {
  // The dashboard reads these tables. If a deploy starts without applying the
  // newest migration files, the rest of the app can still load and the
  // dashboard returns a server error. Create and seed them on every boot.
  await client.query(`
    create table if not exists "DeskTodo" (
      "id" text not null,
      "title" text not null,
      "note" text,
      "link" text not null,
      "done" boolean not null default false,
      "sortOrder" integer not null,
      "createdAt" timestamp(3) not null default current_timestamp,
      constraint "DeskTodo_pkey" primary key ("id")
    )
  `);
  await client.query(`create unique index if not exists "DeskTodo_title_key" on "DeskTodo"("title")`);
  await client.query(`
    create table if not exists "ClosingCheck" (
      "id" text not null,
      "day" text not null,
      "itemKey" text not null,
      "done" boolean not null,
      "actorName" text not null,
      "tickedAt" timestamp(3) not null default current_timestamp,
      constraint "ClosingCheck_pkey" primary key ("id")
    )
  `);
  await client.query(`create unique index if not exists "ClosingCheck_day_itemKey_key" on "ClosingCheck"("day", "itemKey")`);
  await client.query(`create index if not exists "ClosingCheck_day_idx" on "ClosingCheck"("day")`);
  await client.query(`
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
    )
  `);
  await client.query(`create unique index if not exists "SopItem_name_key" on "SopItem"("name")`);

  await client.query(`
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
    on conflict ("id") do nothing
  `);
  await client.query(`
    update "SopItem"
    set "status" = 'drafted_review',
        "note" = 'Drafted 12/30 by Team Training; open questions for Raquel/Brittany'
    where "id" in ('sop-nightly-handoff', 'sop-2027-rates', 'sop-medicare-abn')
  `);
  await client.query(`
    insert into "DeskTodo" ("id", "title", "note", "link", "done", "sortOrder") values
      ('loom-new-patient', 'Record a Loom for the new SOP: New Patient Process (Adult, Peds, Prenatal)', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 1),
      ('loom-autopay', 'Record a Loom for the new SOP: Autopay (5th and 20th)', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 2),
      ('loom-patient-texts', 'Record a Loom for the new SOP: Patient Texts and Cancellation Emails', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 3),
      ('loom-chirohd-schedule', 'Record a Loom for the new SOP: Scheduling and Editing Appointments in ChiroHD', 'The old Loom is outdated, so re-record it.', 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 4),
      ('desk-ask-brittany-insurance', 'Ask Brittany about the insurance verification SOP and Loom', null, 'https://docs.google.com/document/d/1QpDKqKBIhGXbrU5qZEB55XGm6I7fqPLWiHFM-QPCREM/edit', false, 5)
    on conflict ("id") do nothing
  `);
  await client.query(`
    delete from "DeskTodo"
    where "id" in ('loom-opening-office', 'loom-closing-stats', 'loom-newsletter-ghl', 'loom-insurance', 'loom-recall')
  `);
}

function seed(root) {
  const require = createRequire(path.join(root, "package.json"));
  const tsx = require.resolve("tsx/cli");
  execFileSync(process.execPath, [tsx, path.join(root, "prisma/seed.ts")], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  console.log("bootstrap: seeded sample rows");
}

async function runSeed(label, work) {
  try {
    await work();
  } catch (error) {
    console.error(`bootstrap: ${label} seed failed`, safeError(error));
  }
}

async function hideStoredBookingKeys(client) {
  const columns = ["caption", "notes", "googleCopy", "script", "cta", "hook"];
  for (const column of columns) {
    await client.query(
      `update "ReviewItem"
       set "${column}" = regexp_replace("${column}", 'https://portal\\.sked\\.life/new-patient\\?key=[A-Za-z0-9]+', '{{SKED_BOOKING_URL}}', 'g')
       where "${column}" like '%portal.sked.life%'`,
    );
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  bootstrap().catch((error) => {
    console.error("bootstrap:", safeError(error));
    process.exit(1);
  });
}
