export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const flag = globalThis as unknown as { h1Bootstrap?: Promise<void> };
  if (!flag.h1Bootstrap) {
    const specifier = `${process.cwd()}/prisma/bootstrap.mjs`;
    flag.h1Bootstrap = import(/* webpackIgnore: true */ specifier)
      .then((mod: { bootstrap: () => Promise<void> }) => mod.bootstrap())
      .catch((error: unknown) => {
        flag.h1Bootstrap = undefined;
        const message = error instanceof Error ? error.message : "database bootstrap failed";
        console.error("bootstrap:", message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://redacted"));
        throw error;
      });
  }
  await flag.h1Bootstrap;
}
