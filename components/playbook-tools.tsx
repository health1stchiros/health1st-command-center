"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type TrendRow = { id: string; name: string; link: string | null; platform: string; why: string; expiresOn: string | null; used: boolean };
export type FunRow = { id: string; kind: string; text: string };

export function PlaybookTools({ trends, ideas }: { trends: TrendRow[]; ideas: FunRow[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  async function post(body: Record<string, unknown>) {
    const response = await fetch("/api/playbook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    setMessage(response.ok ? "Saved." : payload?.error || "Could not save that.");
    if (response.ok) router.refresh();
  }

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-serif text-2xl">Trending audio and trends</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          TikTok business accounts use only Commercial (Unlimited) library sounds. Put trending audio at low volume under voiceovers.
        </p>
        <form
          className="mt-3 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void post({
              type: "trend",
              name: form.get("name"),
              link: form.get("link"),
              platform: form.get("platform"),
              why: form.get("why"),
              expiresOn: form.get("expiresOn"),
            });
            event.currentTarget.reset();
          }}
        >
          <input name="name" placeholder="Sound or trend name" className="w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
          <input name="link" placeholder="Link, https" className="w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
          <input name="platform" placeholder="TikTok, Instagram, or both" className="w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
          <textarea name="why" placeholder="Why it fits Health 1st" className="w-full rounded-2xl border border-line bg-card px-3 py-2" rows={2} />
          <label className="block text-sm font-semibold">
            Expires by
            <input name="expiresOn" type="date" className="mt-1 w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
          </label>
          <button type="submit" className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white">
            Add trend
          </button>
        </form>
        <div className="mt-3 space-y-2">
          {trends.length === 0 ? <p className="text-sm text-muted">No trends saved yet.</p> : null}
          {trends.map((trend) => (
            <article key={trend.id} className="rounded-card border border-line bg-card p-4">
              <h3 className="font-semibold">{trend.name}</h3>
              <p className="text-sm">{trend.platform}{trend.expiresOn ? ` · use by ${trend.expiresOn}` : ""}{trend.used ? " · used" : ""}</p>
              <p className="mt-1 text-sm leading-6">{trend.why}</p>
              {trend.link ? (
                <a className="mt-1 inline-block text-sm font-semibold text-accent-deep" href={trend.link}>
                  Open sound
                </a>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="min-h-11 rounded-full border border-line px-3 text-sm font-semibold" onClick={() => void post({ type: "trend-used", id: trend.id, used: !trend.used })}>
                  {trend.used ? "Mark unused" : "Mark used"}
                </button>
                <button type="button" className="min-h-11 rounded-full bg-accent px-3 text-sm font-semibold text-white" onClick={() => void post({ type: "trend-reel", id: trend.id })}>
                  Turn into a reel idea
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <FunList ideas={ideas} onPost={post} />
      {message ? <p className="text-sm">{message}</p> : null}
    </div>
  );
}

function FunList({ ideas, onPost }: { ideas: FunRow[]; onPost: (body: Record<string, unknown>) => Promise<void> }) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [kind, setKind] = useState("hook");
  const [text, setText] = useState("");
  const groups = [
    ["hook", "Under 30 seconds"],
    ["poll", "Story polls"],
    ["trend", "Trend ideas"],
  ] as const;
  return (
    <section>
      <h2 className="font-serif text-2xl">Fun ideas</h2>
      {groups.map(([id, label]) => (
        <div key={id} className="mt-3">
          <h3 className="font-semibold">{label}</h3>
          <ul className="mt-2 space-y-2">
            {ideas.filter((idea) => idea.kind === id).map((idea) => (
              <li key={idea.id} className="rounded-2xl bg-soft px-3 py-2">
                <textarea
                  value={drafts[idea.id] ?? idea.text}
                  onChange={(event) => setDrafts((current) => ({ ...current, [idea.id]: event.target.value }))}
                  className="w-full bg-transparent text-sm leading-6"
                  rows={2}
                />
                <button type="button" className="text-sm font-semibold text-accent-deep" onClick={() => void onPost({ type: "fun-edit", id: idea.id, text: drafts[idea.id] ?? idea.text })}>
                  Save edit
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <form
        className="mt-3 space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          void onPost({ type: "fun", kind, text }).then(() => setText(""));
        }}
      >
        <select value={kind} onChange={(event) => setKind(event.target.value)} className="min-h-11 w-full rounded-2xl border border-line bg-card px-3">
          <option value="hook">Hook</option>
          <option value="poll">Story poll</option>
          <option value="trend">Trend idea</option>
        </select>
        <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Add an idea" className="w-full rounded-2xl border border-line bg-card px-3 py-2" rows={2} />
        <button type="submit" className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold">
          Add idea
        </button>
      </form>
    </section>
  );
}
