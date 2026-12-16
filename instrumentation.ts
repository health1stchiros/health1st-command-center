export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const flag = globalThis as unknown as { __h1Bootstrapped?: boolean };
  if (flag.__h1Bootstrapped) return;
  flag.__h1Bootstrapped = true;
  const specifier = `${process.cwd()}/prisma/bootstrap.mjs`;
  await import(/* webpackIgnore: true */ specifier);
}
