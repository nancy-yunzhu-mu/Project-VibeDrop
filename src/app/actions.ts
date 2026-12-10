"use server";

import { revalidatePath } from "next/cache";
import { checkDuration, MAX_CAPTION } from "@/lib/posts";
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

/** Publish a feed post. The video is already uploaded to the "videos" bucket by the browser. */
export async function createPost(input: {
  projectId: string;
  videoPath: string;
  caption: string;
  durationSeconds: number;
}): Promise<FormState> {
  const caption = input.caption.trim();
  if (!input.projectId) return { ok: false, message: "Choose the project this video is about." };
  if (!caption || caption.length > MAX_CAPTION) return { ok: false, message: "Add a caption (up to 1,000 characters)." };
  const duration = checkDuration(input.durationSeconds);
  if (!duration.ok) return { ok: false, message: duration.reason };
  if (!supabaseConfigured()) return { ok: false, message: "Posting needs Supabase to be connected." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Sign in first." };
  if (!input.videoPath.startsWith(`${auth.user.id}/`)) return { ok: false, message: "Upload the video again." };

  const { error } = await supabase.from("posts").insert({
    author_id: auth.user.id, project_id: input.projectId, video_path: input.videoPath,
    caption, duration_seconds: Math.round(input.durationSeconds * 10) / 10,
  });
  if (error) return { ok: false, message: "Could not publish. You can only post about projects you're part of." };
  revalidatePath("/");
  return { ok: true, message: "Posted." };
}

/** Like or unlike a post. In demo mode the like is kept only in the browser. */
export async function setLike(postId: string, like: boolean): Promise<{ ok: boolean; signedIn: boolean }> {
  if (!supabaseConfigured()) return { ok: true, signedIn: false };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, signedIn: false };
  const { error } = like
    ? await supabase.from("post_likes").upsert({ post_id: postId, profile_id: auth.user.id }, { ignoreDuplicates: true })
    : await supabase.from("post_likes").delete().eq("post_id", postId).eq("profile_id", auth.user.id);
  return { ok: !error, signedIn: true };
}
