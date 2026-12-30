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
    const goal = await client.query(`select to_regclass('public."Goal"') as goal`);
    const applied = new Set(done);
    const init = folders.find((name) => name.endsWith("_init"));
    if (init && goal.rows[0]?.goal && !applied.has(init)) {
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
    await client.query(`alter table "StudioReel" add column if not exists "notes" text`);
    const { seedDec28 } = await import("./seed-dec28.mjs");
    await seedDec28(client);
    const { seedStudioPack } = await import("./seed-studio-pack.mjs");
    await seedStudioPack(client);
    const { seedInboxMedia } = await import("./seed-inbox-media.mjs");
    await seedInboxMedia(client);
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

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  bootstrap().catch((error) => {
    console.error("bootstrap:", safeError(error));
    process.exit(1);
  });
}
