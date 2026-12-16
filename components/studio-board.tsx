"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { pickAudioMime, Teleprompter } from "./teleprompter";

export type StudioReel = { id: string; reelKey: string; title: string; script: string };
export type StudioShot = {
  shotKey: string;
  groupName: string;
  title: string;
  description: string;
  seconds: number;
  filmed: boolean;
};
export type StudioAsset = { id: string; kind: string; title: string; tag: string | null; mime: string };
export type StudioMemo = { id: string; title: string; idea: string | null; mime: string };
export type StudioIdea = { id: string; bank: string; title: string; body: string };

const HIPAA = "No patients on camera without signed consent, and no health details.";

const SECTIONS = ["Record", "B-roll", "Library", "Voice", "Banks"] as const;

export function StudioBoard({
  reels,
  shots,
  assets,
  memos,
  ideas,
  initialReel,
}: {
  reels: StudioReel[];
  shots: StudioShot[];
  assets: StudioAsset[];
  memos: StudioMemo[];
  ideas: StudioIdea[];
  initialReel?: string;
}) {
  const router = useRouter();
  const opened = useRef(false);
  const [section, setSection] = useState<(typeof SECTIONS)[number]>("Record");
  const [script, setScript] = useState<{ title: string; script: string; tag: string } | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (opened.current || !initialReel) return;
    const reel = reels.find((item) => item.reelKey === initialReel);
    if (!reel) return;
    opened.current = true;
    setScript({ title: reel.title, script: reel.script, tag: reel.title });
  }, [initialReel, reels]);
  const groups = useMemo(() => {
    const order: string[] = [];
    for (const shot of shots) if (!order.includes(shot.groupName)) order.push(shot.groupName);
    return order;
  }, [shots]);

  async function saveRecording(file: File) {
    const form = new FormData();
    form.set("file", file);
    form.set("kind", "video");
    form.set("title", script?.title || file.name);
    form.set("tag", script?.tag || "");
    const response = await fetch("/api/studio/assets", { method: "POST", body: form });
    if (!response.ok) throw new Error("save failed");
    setMessage("Recording saved in the library.");
    router.refresh();
  }

  async function markFilmed(shotKey: string, filmed: boolean) {
    await fetch("/api/studio", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "shot", shotKey, filmed }),
    });
    router.refresh();
  }

  async function uploadFiles(list: FileList | null, tag: string) {
    if (!list) return;
    for (const file of Array.from(list)) {
      const kind = file.type.startsWith("video/") ? "video" : "photo";
      const form = new FormData();
      form.set("file", file);
      form.set("kind", kind);
      form.set("title", file.name);
      form.set("tag", tag);
      const response = await fetch("/api/studio/assets", { method: "POST", body: form });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setMessage(body?.error || "One file could not be saved.");
      }
    }
    router.refresh();
  }

  async function recordMemo(title: string, idea: string) {
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      setMessage("This browser cannot record audio. Use Safari or Chrome.");
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
    if (!stream) {
      setMessage("Allow the microphone when Safari or Chrome asks.");
      return;
    }
    const mime = pickAudioMime();
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });
    recorder.start();
    setMessage("Recording a voice memo… tap Stop memo when you are done.");
    const stop = document.getElementById("stop-memo");
    await new Promise<void>((resolve) => stop?.addEventListener("click", () => resolve(), { once: true }));
    recorder.stop();
    stream.getTracks().forEach((track) => track.stop());
    await stopped;
    const type = recorder.mimeType || mime || "audio/mp4";
    const file = new File([new Blob(chunks, { type })], "memo.m4a", { type });
    const form = new FormData();
    form.set("file", file);
    form.set("title", title || "Voice memo");
    form.set("idea", idea);
    const response = await fetch("/api/studio/memos", { method: "POST", body: form });
    setMessage(response.ok ? "Voice memo saved." : "The memo could not be saved.");
    router.refresh();
  }

  async function addIdea(bank: "talking" | "trend", title: string, body: string) {
    const response = await fetch("/api/studio", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "idea", bank, title, body }),
    });
    setMessage(response.ok ? "Added." : "Could not add that.");
    router.refresh();
  }

  async function saveAsReel(title: string, text: string) {
    const response = await fetch("/api/studio", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "reel", title, script: text }),
    });
    setMessage(response.ok ? "Saved as a talking reel." : "Could not save that reel.");
    router.refresh();
  }

  return (
    <div>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {SECTIONS.map((item) => (
          <button
            key={item}
            type="button"
            className={`min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold ${section === item ? "bg-accent text-white" : "border border-line bg-card"}`}
            onClick={() => setSection(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {message ? <p className="mb-3 rounded-2xl bg-soft px-3 py-2 text-sm">{message}</p> : null}

      {section === "Record" ? (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">Talking reels, record now</h2>
          {reels.map((reel) => (
            <article key={reel.id} className="rounded-card border border-line bg-card p-4 shadow-card">
              <h3 className="font-serif text-xl">{reel.title}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{reel.script}</p>
              <button
                type="button"
                className="mt-3 min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white"
                onClick={() => setScript({ title: reel.title, script: reel.script, tag: reel.title })}
              >
                Record now
              </button>
            </article>
          ))}
        </section>
      ) : null}

      {section === "B-roll" ? (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">B-roll to film</h2>
          <p className="rounded-2xl bg-butter px-3 py-2 text-sm">{HIPAA}</p>
          {groups.map((group) => (
            <div key={group}>
              <h3 className="font-serif text-xl">{group}</h3>
              <div className="mt-2 space-y-2">
                {shots
                  .filter((shot) => shot.groupName === group)
                  .map((shot) => (
                    <article key={shot.shotKey} className="rounded-card border border-line bg-card p-4">
                      <h4 className="font-semibold">{shot.title}</h4>
                      <p className="mt-1 text-sm leading-6">{shot.description}</p>
                      <p className="mt-1 text-xs text-muted">About {shot.seconds} seconds</p>
                      <label className="mt-2 flex min-h-11 items-center gap-2 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={shot.filmed}
                          onChange={(event) => void markFilmed(shot.shotKey, event.target.checked)}
                        />
                        Mark filmed
                      </label>
                    </article>
                  ))}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {section === "Library" ? (
        <Library assets={assets} onUpload={uploadFiles} onChanged={() => router.refresh()} />
      ) : null}

      {section === "Voice" ? <Voice memos={memos} onRecord={recordMemo} onChanged={() => router.refresh()} /> : null}

      {section === "Banks" ? (
        <Banks
          ideas={ideas}
          onAdd={addIdea}
          onRecord={(title, body) => setScript({ title, script: body, tag: title })}
          onSave={saveAsReel}
        />
      ) : null}

      {script ? (
        <Teleprompter title={script.title} script={script.script} onClose={() => setScript(null)} onSave={saveRecording} />
      ) : null}
    </div>
  );
}

function Library({
  assets,
  onUpload,
  onChanged,
}: {
  assets: StudioAsset[];
  onUpload: (list: FileList | null, tag: string) => Promise<void>;
  onChanged: () => void;
}) {
  const [tag, setTag] = useState("");
  return (
    <section>
      <h2 className="font-serif text-2xl">Upload</h2>
      <p className="mt-2 rounded-2xl bg-butter px-3 py-2 text-sm">{HIPAA}</p>
      <label className="mt-3 block text-sm font-semibold">
        Tag by post or idea
        <input value={tag} onChange={(event) => setTag(event.target.value)} className="mt-1 w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
      </label>
      <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-accent px-4 text-sm font-semibold text-white">
        Upload photos or videos
        <input
          className="sr-only"
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={(event) => void onUpload(event.target.files, tag)}
        />
      </label>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {assets.map((asset) => (
          <article key={asset.id} className="overflow-hidden rounded-2xl border border-line bg-card">
            {asset.kind === "video" || asset.mime.startsWith("video/") ? (
              <video className="aspect-square w-full object-cover" src={`/api/studio/assets/${asset.id}`} controls playsInline />
            ) : (
              <img className="aspect-square w-full object-cover" src={`/api/studio/assets/${asset.id}`} alt="" />
            )}
            <div className="p-2 text-sm">
              <p className="font-semibold">{asset.title}</p>
              {asset.tag ? <p className="text-xs text-muted">{asset.tag}</p> : null}
              <div className="mt-2 flex gap-2">
                <a className="font-semibold text-accent-deep" href={`/api/studio/assets/${asset.id}?download=1`}>
                  Download
                </a>
                <button
                  type="button"
                  className="text-bad"
                  onClick={() => void fetch(`/api/studio/assets/${asset.id}`, { method: "DELETE" }).then(onChanged)}
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Voice({
  memos,
  onRecord,
  onChanged,
}: {
  memos: StudioMemo[];
  onRecord: (title: string, idea: string) => Promise<void>;
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [idea, setIdea] = useState("");
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-2xl">Voice memos</h2>
      <label className="block text-sm font-semibold">
        Title
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
      </label>
      <label className="block text-sm font-semibold">
        Link to a post idea
        <input value={idea} onChange={(event) => setIdea(event.target.value)} placeholder="Optional" className="mt-1 w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
      </label>
      <div className="flex gap-2">
        <button type="button" className="min-h-11 flex-1 rounded-full bg-accent font-semibold text-white" onClick={() => void onRecord(title, idea)}>
          Record memo
        </button>
        <button id="stop-memo" type="button" className="min-h-11 flex-1 rounded-full border border-line font-semibold">
          Stop memo
        </button>
      </div>
      {memos.map((memo) => (
        <article key={memo.id} className="rounded-card border border-line bg-card p-4">
          <p className="font-semibold">{memo.title}</p>
          {memo.idea ? <p className="text-sm text-muted">{memo.idea}</p> : null}
          <audio className="mt-2 w-full" src={`/api/studio/memos/${memo.id}`} controls />
          <button
            type="button"
            className="mt-2 text-sm text-bad"
            onClick={() => void fetch(`/api/studio/memos/${memo.id}`, { method: "DELETE" }).then(onChanged)}
          >
            Delete
          </button>
        </article>
      ))}
    </section>
  );
}

function Banks({
  ideas,
  onAdd,
  onRecord,
  onSave,
}: {
  ideas: StudioIdea[];
  onAdd: (bank: "talking" | "trend", title: string, body: string) => Promise<void>;
  onRecord: (title: string, body: string) => void;
  onSave: (title: string, body: string) => Promise<void>;
}) {
  const [bank, setBank] = useState<"talking" | "trend">("talking");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const rows = ideas.filter((idea) => idea.bank === bank);
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-2xl">{bank === "talking" ? "Talking bank" : "Trend bank"}</h2>
      <div className="flex gap-2">
        <button type="button" className={`min-h-11 flex-1 rounded-full text-sm font-semibold ${bank === "talking" ? "bg-accent text-white" : "border border-line"}`} onClick={() => setBank("talking")}>
          Talking bank
        </button>
        <button type="button" className={`min-h-11 flex-1 rounded-full text-sm font-semibold ${bank === "trend" ? "bg-accent text-white" : "border border-line"}`} onClick={() => setBank("trend")}>
          Trend bank
        </button>
      </div>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          void onAdd(bank, title, body).then(() => {
            setTitle("");
            setBody("");
          });
        }}
      >
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" className="w-full min-h-11 rounded-2xl border border-line bg-card px-3" />
        <textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder={bank === "trend" ? "Hook" : "Reel idea"} className="w-full rounded-2xl border border-line bg-card px-3 py-2" rows={3} />
        <button type="submit" className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold">
          Add
        </button>
      </form>
      {rows.map((idea) => (
        <article key={idea.id} className="rounded-card border border-line bg-card p-4">
          <h3 className="font-semibold">{idea.title}</h3>
          <p className="mt-1 text-sm leading-6">{idea.body}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white" onClick={() => onRecord(idea.title, idea.body)}>
              Use as script
            </button>
            <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold" onClick={() => void onSave(idea.title, idea.body)}>
              Save as reel
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
