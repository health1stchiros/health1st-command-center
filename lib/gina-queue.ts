import { prisma } from "./prisma";

export async function queueTalkingReel(reel: { reelKey: string; title: string; script: string }) {
  const taskKey = `film-${reel.reelKey}`;
  await prisma.ginaTask.upsert({
    where: { taskKey },
    create: {
      id: taskKey,
      taskKey,
      kind: "film",
      title: reel.title,
      script: reel.script,
      reelKey: reel.reelKey,
      status: "needs_gina",
    },
    update: { title: reel.title, script: reel.script, reelKey: reel.reelKey },
  });
}
