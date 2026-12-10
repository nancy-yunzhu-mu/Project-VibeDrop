"use client";

import { useActionState, useState } from "react";
import { requestPilot, type FormState } from "@/app/actions";

export function TryItLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="btn-primary">
      Try it free
    </a>
  );
}

export function PilotRequest({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(requestPilot, { ok: false, message: "" });

  if (!open) {
    return (
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        Request a free pilot
      </button>
    );
  }
  if (state.ok) return <p className="notice">{state.message}</p>;

  return (
    <form action={action} className="card space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      <label className="field">Name<input name="name" required /></label>
      <label className="field">Email<input name="email" type="email" required /></label>
      <label className="field">Organisation (optional)<input name="organisation" /></label>
      <label className="field">
        What would you like to test, and where?
        <textarea name="message" rows={3} required minLength={10} />
      </label>
      {state.message && <p className="error">{state.message}</p>}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
