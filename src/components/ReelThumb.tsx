import Link from "next/link";
import { formatDuration } from "@/lib/posts";
import type { FeedItem } from "@/lib/types";

/** A vertical video tile for project pages; opens the feed. */
export function ReelThumb({ item }: { item: FeedItem }) {
  const { post } = item;
  return (
    <Link href="/" className="group block">
      <div className="relative overflow-hidden rounded-xl bg-neutral-900" style={{ aspectRatio: "9 / 16" }}>
        {post.videoUrl ? (
          <video src={post.videoUrl} poster={post.posterUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-neutral-700 to-neutral-950" role="img" aria-label="Sample video placeholder">
            <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8 fill-white/80" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          </div>
        )}
        <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-xs font-medium text-white">{formatDuration(post.durationSeconds)}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-neutral-700 group-hover:text-neutral-900">{post.caption}</p>
    </Link>
  );
}
