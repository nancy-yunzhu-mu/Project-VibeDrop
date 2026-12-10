export const MIN_SECONDS = 30;
export const MAX_SECONDS = 180;
export const MAX_CAPTION = 1000;

export type DurationCheck = { ok: true } | { ok: false; reason: string };

/** Feed videos run 30 seconds to 3 minutes. The database enforces the same rule. */
export function checkDuration(seconds: number): DurationCheck {
  if (!Number.isFinite(seconds) || seconds <= 0) return { ok: false, reason: "We couldn't read the video's length." };
  if (seconds < MIN_SECONDS) return { ok: false, reason: `Videos need to be at least 30 seconds (this one is ${formatDuration(seconds)}).` };
  if (seconds > MAX_SECONDS) return { ok: false, reason: `Videos can be up to 3 minutes (this one is ${formatDuration(seconds)}).` };
  return { ok: true };
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Turn a stored path into a playable URL: full URLs pass through, bucket paths use Supabase's public URL. */
export function videoUrl(path: string | null | undefined, supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//.test(path)) return path;
  if (!supabaseUrl) return undefined;
  return `${supabaseUrl}/storage/v1/object/public/videos/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function timeAgo(iso: string, now = new Date()): string {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
