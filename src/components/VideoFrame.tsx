import { formatDuration } from "@/lib/posts";

/** A feed video, or a placeholder frame when there is no file (demo mode). */
export function VideoFrame({ src, poster, duration, label }: { src?: string; poster?: string; duration: number; label: string }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-neutral-900">
      {src ? (
        <video src={src} poster={poster} controls preload="metadata" playsInline className="h-full w-full object-contain" aria-label={label} />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-neutral-800 to-neutral-950 text-white" role="img" aria-label={`${label} (sample video placeholder)`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
            <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6 fill-white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          </span>
          <span className="px-6 text-center text-sm text-white/80">{label}</span>
        </div>
      )}
      <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">
        {formatDuration(duration)}
      </span>
    </div>
  );
}
