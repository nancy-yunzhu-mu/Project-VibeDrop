"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPost } from "@/app/actions";
import { checkDuration, formatDuration, MAX_CAPTION } from "@/lib/posts";
import { createClient } from "@/lib/supabase/client";

function readDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(v.duration); };
    v.onerror = () => { URL.revokeObjectURL(url); resolve(NaN); };
    v.src = url;
  });
}

export function Composer({ userId, projects }: { userId: string; projects: { id: string; title: string }[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onFile(f: File | undefined) {
    setError(""); setFile(null); setDuration(null);
    if (!f) return;
    const d = await readDuration(f);
    const check = checkDuration(d);
    if (!check.ok) { setError(check.reason); return; }
    setFile(f); setDuration(d);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file || duration === null) { setError("Choose a video of 30 seconds to 3 minutes."); return; }
    const form = new FormData(e.currentTarget);
    setBusy(true); setError("");
    const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await createClient().storage.from("videos").upload(path, file, { contentType: file.type });
    if (upErr) { setBusy(false); setError("Upload failed. Check the file is MP4, WebM or MOV and under 200 MB."); return; }
    const res = await createPost({
      projectId: String(form.get("projectId") ?? ""), videoPath: path,
      caption: String(form.get("caption") ?? ""), durationSeconds: duration,
    });
    setBusy(false);
    if (!res.ok) { setError(res.message); return; }
    router.push("/");
  }

  if (projects.length === 0) {
    return <p className="locked">Add a project first: every video links to a project page.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <label className="field">
        Project
        <select name="projectId" required className="mt-1 block w-full rounded-lg border border-neutral-300 px-3 py-2 font-normal">
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </label>
      <label className="field">
        Video: vertical (9:16) works best, 30 seconds to 3 minutes, MP4, WebM or MOV
        <input type="file" accept="video/mp4,video/webm,video/quicktime" required onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      {duration !== null && <p className="text-sm text-neutral-600">Length: {formatDuration(duration)}</p>}
      <label className="field">
        Caption
        <textarea name="caption" rows={4} maxLength={MAX_CAPTION} required placeholder="What did you build, and what's new in this video?" />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Uploading…" : "Post"}</button>
    </form>
  );
}
