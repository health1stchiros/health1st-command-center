export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const flag = globalThis as unknown as { h1Bootstrap?: Promise<void> };
  if (!flag.h1Bootstrap) {
    const specifier = `${process.cwd()}/prisma/bootstrap.mjs`;
    flag.h1Bootstrap = import(/* webpackIgnore: true */ specifier)
      .then((mod: { bootstrap: () => Promise<void> }) => mod.bootstrap())
      .catch(async (error: unknown) => {
        flag.h1Bootstrap = undefined;
        const message = error instanceof Error ? error.message : "database bootstrap failed";
        console.error("bootstrap:", message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://redacted"));
        try {
          const { errorReport, recordServerError } = await import("./lib/server-error");
          await recordServerError(errorReport(error, "startup", "BOOT"));
        } catch (recordError) {
          const detail = recordError instanceof Error ? recordError.message : "could not record startup error";
          console.error("bootstrap record failed", detail);
        }
      });
  }
  await flag.h1Bootstrap;
}

export async function onRequestError(error: unknown, request: { path?: string; method?: string }) {
  const message = error instanceof Error ? error.message : "request failed";
  console.error("request error", { method: request.method, path: request.path, error: message });
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { errorReport, recordServerError } = await import("./lib/server-error");
  await recordServerError(errorReport(error, request.path || "unknown", request.method || "unknown"));
}
