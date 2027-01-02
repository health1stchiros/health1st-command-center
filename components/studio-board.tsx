"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pickAudioMime, Teleprompter } from "./teleprompter";

export type StudioReel = { id: string; reelKey: string; title: string; script: string; notes: string | null };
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

const SECTIONS = ["Record", "Together", "Photos", "Library", "Voice", "Banks", "Ideas"] as const;

export type PostIdea = {
  id: string;
  kind?: string;
  body: string;
  link?: string | null;
  note?: string | null;
  fromName: string;
  status: string;
  mediaMime: string | null;
};
export type FilmingPrompt = { postKey: string; title: string; filmingBrief: string | null; assignee: string | null; format: string | null };

export function StudioBoard({
  reels,
  assets,
  memos,
  ideas,
  postIdeas,
  filming,
  initialReel,
}: {
  reels: StudioReel[];
  assets: StudioAsset[];
  memos: StudioMemo[];
  ideas: StudioIdea[];
  postIdeas: PostIdea[];
  filming: FilmingPrompt[];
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
          {filming.length ? (
            <section className="space-y-3" data-testid="filming-prompts">
              <h3 className="font-serif text-xl">Needs filming</h3>
              <p className="text-sm text-muted">These drafts are for Dr. Gina or Raquel to film. They are not ready to post.</p>
              {filming.map((item) => (
                <article key={item.postKey} className="rounded-card border border-line bg-card p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{item.assignee || "Dr. Gina or Raquel"}</p>
                  <h4 className="font-serif text-xl">{item.title}</h4>
                  {item.format ? <p className="mt-1 text-sm text-muted">{item.format}</p> : null}
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.filmingBrief || "Shot list, who is on camera, and the lines still need to be written."}</p>
                  <button
                    type="button"
                    className="mt-3 min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white"
                    onClick={() =>
                      void fetch(`/api/review/items/${encodeURIComponent(item.postKey)}/filmed`, { method: "POST" }).then((response) => {
                        setMessage(response.ok ? "Marked filmed. It is back in the Inbox." : "Could not mark that filmed.");
                        router.refresh();
                      })
                    }
                  >
                    Mark filmed
                  </button>
                </article>
              ))}
            </section>
          ) : null}
          {reels.map((reel) => {
            const notes = readNotes(reel.notes);
            return (
              <article key={reel.id} className="rounded-card border border-line bg-card p-4 shadow-card" data-testid="studio-script">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{reel.reelKey}</p>
                <h3 className="font-serif text-xl">{reel.title}</h3>
                {notes.visualHook ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">0–2s hook: </span>{notes.visualHook}</p> : null}
                {notes.compliance?.toLowerCase().includes("hold") ? <p className="mt-2 rounded-2xl bg-butter px-3 py-2 text-sm font-semibold">{notes.compliance}</p> : null}
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{reel.script}</p>
                {notes.deliveryNotes ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">Delivery: </span>{notes.deliveryNotes}</p> : null}
                {notes.shareAndSave ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">Share and save: </span>{notes.shareAndSave}</p> : null}
                {notes.cta ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">CTA: </span>{notes.cta}</p> : null}
                <button
                  type="button"
                  className="mt-3 min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white"
                  onClick={() => setScript({ title: reel.title, script: reel.script, tag: reel.title })}
                >
                  Record now
                </button>
              </article>
            );
          })}
        </section>
      ) : null}

      {section === "Together" ? (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">Film Together (Dr. Gina + Raquel)</h2>
          {ideas.filter((idea) => idea.bank === "film-together").map((idea) => {
            const trend = readNotes(idea.body);
            return (
              <article key={idea.id} className="rounded-card border border-line bg-card p-4 shadow-card" data-testid="film-together">
                <h3 className="font-serif text-xl">{idea.title}</h3>
                {trend.hook ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">Hook: </span>{trend.hook}</p> : null}
                {trend.example?.startsWith("https://") ? (
                  <a className="mt-2 inline-block text-sm font-semibold text-accent-deep" href={trend.example} target="_blank" rel="noreferrer">
                    Open the example video
                  </a>
                ) : null}
                {trend.script ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{trend.script}</p> : null}
                {trend.notes ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6"><span className="font-semibold">Filming notes: </span>{trend.notes}</p> : null}
                <button type="button" className="mt-3 min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white" onClick={() => setScript({ title: idea.title, script: trend.script || idea.body, tag: idea.title })}>
                  Record now
                </button>
              </article>
            );
          })}
        </section>
      ) : null}

      {section === "Photos" ? (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">Personal photo prompts</h2>
          {ideas.filter((idea) => idea.bank === "photo").map((idea) => {
            const photo = readNotes(idea.body);
            return (
              <article key={idea.id} className="rounded-card border border-line bg-card p-4 shadow-card" data-testid="photo-prompt">
                <h3 className="font-serif text-xl">{idea.title}</h3>
                {photo.prompt ? <p className="mt-2 text-sm leading-6">{photo.prompt}</p> : null}
                {photo.tips ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">Framing: </span>{photo.tips}</p> : null}
                {photo.use ? <p className="mt-2 text-sm leading-6"><span className="font-semibold">Use: </span>{photo.use}</p> : null}
              </article>
            );
          })}
        </section>
      ) : null}

      {section === "Library" ? (
        <Library assets={assets} onUpload={uploadFiles} onChanged={() => router.refresh()} />
      ) : null}

      {section === "Voice" ? <Voice memos={memos} onRecord={recordMemo} onChanged={() => router.refresh()} /> : null}

      {section === "Ideas" ? <PostIdeas ideas={postIdeas} onChanged={() => router.refresh()} onMessage={setMessage} /> : null}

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

function readNotes(value: string | null): Record<string, string> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [key, item] of Object.entries(parsed)) {
      if (typeof item === "string") out[key] = item;
      else if (Array.isArray(item)) out[key] = item.map(String).join("\n");
    }
    return out;
  } catch {
    return {};
  }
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

const STATUS_LABEL: Record<string, string> = { new: "New", in_progress: "In progress", drafted: "Drafted" };

function PostIdeas({
  ideas,
  onChanged,
  onMessage,
}: {
  ideas: PostIdea[];
  onChanged: () => void;
  onMessage: (message: string) => void;
}) {
  const [body, setBody] = useState("");
  const [fromName, setFromName] = useState("Dr. Gina");
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [likedFile, setLikedFile] = useState<File | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const form = new FormData();
    form.set("kind", "idea");
    form.set("body", body);
    form.set("fromName", fromName);
    if (file) form.set("file", file);
    const response = await fetch("/api/studio/post-ideas", { method: "POST", body: form });
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      onMessage(payload?.error || "Could not save that idea.");
      return;
    }
    setBody("");
    setFile(null);
    onMessage("Idea saved.");
    onChanged();
  }

  async function setStatus(id: string, status: string) {
    const response = await fetch("/api/studio/post-ideas", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!response.ok) onMessage("Could not update that idea.");
    onChanged();
  }

  return (
    <section className="space-y-3" data-testid="post-ideas">
      <h2 className="font-serif text-2xl">Post Ideas</h2>
      <form className="space-y-3 rounded-card border border-line bg-card p-4" onSubmit={(event) => void submit(event)}>
        <label className="block text-sm font-semibold">
          Idea
          <textarea value={body} onChange={(event) => setBody(event.target.value)} className="mt-1 w-full rounded-2xl border border-line p-3" rows={4} />
        </label>
        <label className="block text-sm font-semibold">
          From
          <select value={fromName} onChange={(event) => setFromName(event.target.value)} className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-card px-3">
            <option>Dr. Gina</option>
            <option>Raquel</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Photo or video, optional
          <input type="file" accept="image/*,video/*" className="mt-1 block w-full text-sm" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        </label>
        <button type="submit" className="min-h-11 w-full rounded-full bg-accent font-semibold text-white">
          Save idea
        </button>
      </form>
      <form
        className="space-y-3 rounded-card border border-line bg-card p-4"
        data-testid="liked-post"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData();
          form.set("kind", "liked");
          form.set("fromName", fromName);
          form.set("link", link);
          form.set("note", note);
          form.set("body", note || "Liked post");
          if (likedFile) form.set("file", likedFile);
          void fetch("/api/studio/post-ideas", { method: "POST", body: form }).then(async (response) => {
            const payload = (await response.json().catch(() => null)) as { error?: string } | null;
            if (!response.ok) {
              onMessage(payload?.error || "Could not save that post.");
              return;
            }
            setLink("");
            setNote("");
            setLikedFile(null);
            onMessage("Liked post saved.");
            onChanged();
          });
        }}
      >
        <h3 className="font-serif text-xl">Post we like</h3>
        <label className="block text-sm font-semibold">
          Instagram, TikTok, or Facebook link
          <input value={link} onChange={(event) => setLink(event.target.value)} className="mt-1 min-h-11 w-full rounded-2xl border border-line px-3" />
        </label>
        <label className="block text-sm font-semibold">
          Screenshot or video
          <input type="file" accept="image/*,video/*" className="mt-1 block w-full text-sm" onChange={(event) => setLikedFile(event.target.files?.[0] ?? null)} />
        </label>
        <label className="block text-sm font-semibold">
          Note, optional
          <textarea value={note} onChange={(event) => setNote(event.target.value)} className="mt-1 w-full rounded-2xl border border-line p-3" rows={3} />
        </label>
        <button type="submit" className="min-h-11 w-full rounded-full border border-line font-semibold">
          Save liked post
        </button>
      </form>
      {ideas.length === 0 ? <p className="text-sm text-muted">No post ideas yet.</p> : null}
      {ideas.map((idea) => (
        <article key={idea.id} className="rounded-card border border-line bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {idea.fromName} · {STATUS_LABEL[idea.status] || idea.status}
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{idea.body}</p>
          {idea.link ? (
            <a className="mt-2 block text-sm font-semibold text-accent" href={idea.link}>
              {idea.link}
            </a>
          ) : null}
          {idea.note && idea.note !== idea.body ? <p className="mt-1 text-sm text-muted">{idea.note}</p> : null}
          {idea.mediaMime?.startsWith("video/") ? (
            <video className="mt-2 w-full rounded-2xl" src={`/api/studio/post-ideas/${idea.id}`} controls />
          ) : idea.mediaMime ? (
            <img className="mt-2 max-h-64 rounded-2xl" src={`/api/studio/post-ideas/${idea.id}`} alt="" />
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            {(["new", "in_progress", "drafted"] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`min-h-11 rounded-full px-3 text-sm font-semibold ${idea.status === status ? "bg-accent text-white" : "border border-line"}`}
                onClick={() => void setStatus(idea.id, status)}
              >
                {STATUS_LABEL[status]}
              </button>
            ))}
          </div>
        </article>
      ))}
    </section>
  );
}
