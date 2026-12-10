"use server";

import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export interface FormState {
  ok: boolean;
  message: string;
}

/** Hardware "Try it": ask the builder for a free pilot or a test unit. */
export async function requestPilot(_prev: FormState, form: FormData): Promise<FormState> {
  const projectId = String(form.get("projectId") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const organisation = String(form.get("organisation") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();

  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || message.length < 10) {
    return { ok: false, message: "Please give your name, a valid email and a short note (10+ characters)." };
  }
  if (!supabaseConfigured()) {
    return { ok: true, message: "Demo mode: request not saved. With Supabase connected, the builder gets it." };
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("pilot_requests").insert({
    project_id: projectId, requester_id: auth.user?.id ?? null,
    name, email, organisation: organisation || null, message,
  });
  if (error) return { ok: false, message: "Could not send the request. Please try again." };
  return { ok: true, message: "Sent. The builder will reply by email if they can run a pilot." };
}

/** Ask the builder for the on-request level (code, architecture, data). */
export async function requestAccess(_prev: FormState, form: FormData): Promise<FormState> {
  const projectId = String(form.get("projectId") ?? "");
  const message = String(form.get("message") ?? "").trim();
  if (!supabaseConfigured()) return { ok: true, message: "Demo mode: request not saved." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Sign in first." };
  const { error } = await supabase
    .from("access_requests").insert({ project_id: projectId, requester_id: auth.user.id, message: message || null });
  if (error) return { ok: false, message: "Only identity-checked members can ask, once per project." };
  return { ok: true, message: "Requested. The builder decides who sees this level." };
}
