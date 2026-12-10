"use client";

import { useActionState } from "react";
import { requestAccess, type FormState } from "@/app/actions";

export function RequestAccess({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestAccess, { ok: false, message: "" });
  if (state.ok) return <p className="notice">{state.message}</p>;
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="projectId" value={projectId} />
      <textarea name="message" rows={2} placeholder="Why you'd like to see the code (optional)" className="w-full" />
      {state.message && <p className="error">{state.message}</p>}
      <button type="submit" className="btn-secondary" disabled={pending}>
        {pending ? "Requesting…" : "Request code and architecture"}
      </button>
    </form>
  );
}
