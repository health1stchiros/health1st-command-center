"use client";

import { useEffect, useRef, useState } from "react";

export function pickVideoMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const options = ["video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
  return options.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function pickAudioMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const options = ["audio/mp4", "audio/webm", "audio/wav"];
  return options.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function Teleprompter({
  title,
  script,
  onClose,
  onSave,
}: {
  title: string;
  script: string;
  onClose: () => void;
  onSave: (file: File) => Promise<void>;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [mirror, setMirror] = useState(true);
  const [fontSize, setFontSize] = useState(28);
  const [speed, setSpeed] = useState(28);
  const [scrollOn, setScrollOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState("");
  const [savedName, setSavedName] = useState("");
  const offsetRef = useRef(0);
  const lastRef = useRef(0);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let gone = false;
    async function open() {
      setError("");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } },
        });
        if (gone) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        setError("Allow the camera and microphone when the browser asks. On iPhone, that prompt comes from Safari.");
      }
    }
    void open();
    return () => {
      gone = true;
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [facing]);

  useEffect(() => {
    if (!scrollOn) return;
    let frame = 0;
    lastRef.current = performance.now();
    const tick = (now: number) => {
      const delta = (now - lastRef.current) / 1000;
      lastRef.current = now;
      offsetRef.current += speed * delta;
      setOffset(offsetRef.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scrollOn, speed]);

  function startRecording() {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      setError("This browser cannot record video. Use Safari or Chrome.");
      return;
    }
    chunksRef.current = [];
    const mime = pickVideoMime();
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const type = recorder.mimeType || mime || "video/mp4";
      const blob = new Blob(chunksRef.current, { type });
      const extension = type.includes("webm") ? "webm" : "mp4";
      const file = new File([blob], `${title}.${extension}`, { type });
      const url = URL.createObjectURL(blob);
      setSavedUrl(url);
      setSavedName(file.name);
      setSaving(true);
      void onSave(file)
        .catch(() => setError("The recording is ready to download. Saving it to the library failed."))
        .finally(() => setSaving(false));
    };
    recorderRef.current = recorder;
    recorder.start();
    offsetRef.current = 0;
    setOffset(0);
    setScrollOn(true);
    setRecording(true);
    setSavedUrl("");
  }

  function pause() {
    const recorder = recorderRef.current;
    if (recorder && recording) {
      if (scrollOn && typeof recorder.pause === "function" && recorder.state === "recording") recorder.pause();
      if (!scrollOn && typeof recorder.resume === "function" && recorder.state === "paused") recorder.resume();
    }
    setScrollOn((value) => !value);
  }

  function stop() {
    setScrollOn(false);
    setRecording(false);
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="relative h-[38%] overflow-hidden border-b border-white/20 px-4 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-white/70">{title}</p>
        <div className="mt-2" style={{ transform: `translateY(-${offset}px)`, fontSize, lineHeight: 1.35 }}>
          {script}
        </div>
      </div>
      <video
        ref={videoRef}
        className="min-h-0 flex-1 bg-black object-cover"
        style={{ transform: mirror ? "scaleX(-1)" : undefined }}
        playsInline
        muted
        autoPlay
      />
      <div className="space-y-2 bg-black/90 px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {error ? <p className="text-sm text-butter">{error}</p> : null}
        <div className="flex flex-wrap gap-2 text-xs">
          <label className="flex items-center gap-2">
            Speed
            <input type="range" min={12} max={80} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
          </label>
          <label className="flex items-center gap-2">
            Size
            <input type="range" min={18} max={42} value={fontSize} onChange={(event) => setFontSize(Number(event.target.value))} />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {!recording ? (
            <button type="button" className="min-h-11 rounded-full bg-bad px-4 text-sm font-semibold" onClick={startRecording}>
              Record
            </button>
          ) : (
            <>
              <button type="button" className="min-h-11 rounded-full border border-white/40 px-4 text-sm font-semibold" onClick={pause}>
                {scrollOn ? "Pause" : "Play"}
              </button>
              <button type="button" className="min-h-11 rounded-full bg-white px-4 text-sm font-semibold text-ink" onClick={stop}>
                {saving ? "Saving…" : "Stop and save"}
              </button>
            </>
          )}
          <button type="button" className="min-h-11 rounded-full border border-white/40 px-4 text-sm" onClick={() => setMirror((value) => !value)}>
            {mirror ? "Mirror on" : "Mirror off"}
          </button>
          <button
            type="button"
            className="min-h-11 rounded-full border border-white/40 px-4 text-sm"
            onClick={() => setFacing((value) => (value === "user" ? "environment" : "user"))}
          >
            {facing === "user" ? "Front camera" : "Back camera"}
          </button>
          {savedUrl ? (
            <a className="inline-flex min-h-11 items-center rounded-full bg-accent px-4 text-sm font-semibold" href={savedUrl} download={savedName}>
              Download
            </a>
          ) : null}
          <button type="button" className="min-h-11 rounded-full px-4 text-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
