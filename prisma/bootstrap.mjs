import { execSync } from "child_process";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { PrismaClient } = require("@prisma/client");

const url = process.env.DATABASE_URL ?? "";
if (url.startsWith("postgres")) {
  execSync("prisma migrate deploy", { stdio: "inherit" });
  const prisma = new PrismaClient();
  const goals = await prisma.goal.count();
  await prisma.$disconnect();
  if (goals === 0) {
    execSync("tsx prisma/seed.ts", { stdio: "inherit" });
  }
}
