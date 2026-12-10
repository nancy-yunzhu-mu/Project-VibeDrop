"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { setLike } from "@/app/actions";
import { formatDuration } from "@/lib/posts";
import type { FeedItem } from "@/lib/types";
import { TimeAgo } from "./TimeAgo";

// Full-screen vertical video feed: one post per screen, snap scrolling, details over the video,
// actions down the right-hand side. Arrow keys and J/K move between posts.

const BACKDROPS = [
  "from-indigo-700 via-indigo-900 to-neutral-950",
  "from-teal-600 via-teal-900 to-neutral-950",
  "from-rose-600 via-rose-900 to-neutral-950",
  "from-amber-600 via-amber-900 to-neutral-950",
];

function backdrop(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BACKDROPS[h % BACKDROPS.length];
}

export function Reels({ items, siteUrl }: { items: FeedItem[]; siteUrl: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [toast, setToast] = useState("");

  // Track which post fills the screen.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll("[data-index]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items.length]);

  const go = useCallback((delta: number) => {
    const root = scroller.current;
    if (!root) return;
    root.scrollBy({ top: delta * root.clientHeight, behavior: "smooth" });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); go(1); }
      if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); go(-1); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  if (items.length === 0) {
    return (
      <div className="flex h-[calc(100dvh-3rem)] flex-col items-center justify-center gap-4 bg-neutral-950 px-6 text-center text-white">
        <p className="text-lg font-semibold">No videos yet</p>
        <Link href="/post/new" className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-neutral-900">Post the first one</Link>
      </div>
    );
  }

  return (
    <div className="relative bg-neutral-950">
      <div
        ref={scroller}
        className="h-[calc(100dvh-3rem)] snap-y snap-mandatory overflow-y-scroll overscroll-contain [scrollbar-width:none]"
        aria-label="Video feed"
      >
        {items.map((item, i) => (
          <Reel
            key={item.post.id}
            item={item}
            index={i}
            isActive={i === active}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            pageUrl={`${siteUrl}/p/${item.project.slug}`}
            onToast={setToast}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-4 hidden flex-col items-center justify-center gap-3 lg:flex">
        <button type="button" onClick={() => go(-1)} disabled={active === 0} aria-label="Previous video" className="pointer-events-auto rounded-full bg-white/10 p-3 text-white hover:bg-white/20 disabled:opacity-30">
          <Chevron up />
        </button>
        <button type="button" onClick={() => go(1)} disabled={active === items.length - 1} aria-label="Next video" className="pointer-events-auto rounded-full bg-white/10 p-3 text-white hover:bg-white/20 disabled:opacity-30">
          <Chevron />
        </button>
      </div>

      {toast && (
        <p role="status" className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-medium text-neutral-900 shadow">{toast}</p>
      )}
    </div>
  );
}

function Reel({
  item, index, isActive, muted, onToggleMute, pageUrl, onToast,
}: {
  item: FeedItem; index: number; isActive: boolean; muted: boolean; onToggleMute: () => void;
  pageUrl: string; onToast: (msg: string) => void;
}) {
  const { post, author, project } = item;
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [liked, setLiked] = useState(post.likedByViewer);
  const [likes, setLikes] = useState(post.likeCount);

  // Play the post on screen; pause the rest.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (isActive && !paused) v.play().catch(() => setPaused(true));
    else v.pause();
  }, [isActive, paused]);

  async function toggleLike() {
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    const res = await setLike(post.id, next);
    if (!res.ok) {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
      onToast(res.signedIn ? "Couldn't save your like" : "Sign in to like videos");
    }
  }

  async function share() {
    const data = { title: project.title, text: `${project.title}: ${project.problem}`, url: pageUrl };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(pageUrl);
      onToast("Link to the project copied");
    } catch {
      window.open(`https://x.com/intent/post?text=${encodeURIComponent(data.text)}&url=${encodeURIComponent(pageUrl)}`, "_blank", "noopener");
    }
  }

  const initials = author.displayName.split(" ").map((w) => w[0]).slice(0, 2).join("");

  return (
    <section data-index={index} className="relative flex h-full snap-start snap-always items-center justify-center" aria-label={`${author.displayName}: ${project.title}`}>
      <div className="relative h-full w-full overflow-hidden bg-black sm:my-3 sm:aspect-[9/16] sm:h-[calc(100%-1.5rem)] sm:w-auto sm:max-w-full sm:rounded-2xl">
        {post.videoUrl ? (
          <video
            ref={video}
            src={post.videoUrl}
            poster={post.posterUrl}
            muted={muted}
            loop
            playsInline
            preload="metadata"
            onClick={() => setPaused((p) => !p)}
            className="h-full w-full cursor-pointer object-cover"
          />
        ) : (
          <div className={`flex h-full w-full flex-col items-center justify-center gap-4 bg-gradient-to-b ${backdrop(project.slug)} px-8 text-center text-white`} role="img" aria-label={`Sample video placeholder for ${project.title}`}>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
              <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </span>
            <span className="text-xl font-semibold leading-tight">{project.title}</span>
            <span className="text-xs uppercase tracking-wide text-white/60">Sample video</span>
          </div>
        )}

        {post.videoUrl && paused && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full bg-black/40 p-5"><svg viewBox="0 0 24 24" className="h-8 w-8 fill-white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg></span>
          </span>
        )}

        <div className="absolute right-3 top-3 flex items-center gap-2">
          <span className="rounded bg-black/50 px-1.5 py-0.5 text-xs font-medium text-white">{formatDuration(post.durationSeconds)}</span>
          {post.videoUrl && (
            <button type="button" onClick={onToggleMute} aria-label={muted ? "Turn sound on" : "Turn sound off"} className="rounded-full bg-black/50 p-2 text-white">
              {muted ? <SoundOff /> : <SoundOn />}
            </button>
          )}
        </div>

        {/* Details over the bottom of the video */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent pb-4 pl-4 pr-20 pt-24 text-white">
          <Link href={`/b/${author.handle}`} className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-neutral-900" aria-hidden="true">{initials}</span>
            <span className="font-semibold">{author.displayName}</span>
            {author.identityChecked && <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-medium text-emerald-200 ring-1 ring-emerald-300/40">Identity checked</span>}
          </Link>
          <button type="button" onClick={() => setExpanded((x) => !x)} className={`mt-2 w-full text-left text-sm leading-snug ${expanded ? "" : "line-clamp-2"}`}>
            {post.caption}
          </button>
          <p className="mt-1 text-xs text-white/60"><TimeAgo iso={post.createdAt} /></p>
          <Link href={`/p/${project.slug}`} className="mt-3 flex items-center gap-3 rounded-xl bg-white/15 px-3 py-2 backdrop-blur-sm hover:bg-white/25">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{project.title}</span>
              <span className="block truncate text-xs text-white/75">
                {project.kind === "hardware" ? "Physical AI" : "Software"}
                {project.buildTimeDays !== undefined && <> · built in {project.buildTimeDays} days</>}
                {project.buildCostGbp !== undefined && <> · £{project.buildCostGbp.toLocaleString("en-GB")}</>}
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold">View project</span>
          </Link>
        </div>

        {/* Actions */}
        <div className="absolute bottom-28 right-2 flex flex-col items-center gap-5 text-white">
          <RailButton label={liked ? "Unlike" : "Like"} onClick={toggleLike} caption={likes > 0 ? String(likes) : "Like"}>
            <svg viewBox="0 0 24 24" className={`h-7 w-7 ${liked ? "fill-rose-500 stroke-rose-500" : "fill-none stroke-white"}`} strokeWidth={2} aria-hidden="true">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" strokeLinejoin="round" />
            </svg>
          </RailButton>
          <RailButton label="Share" onClick={share} caption="Share">
            <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-white" strokeWidth={2} aria-hidden="true">
              <path d="M14 5l7 7-7 7M21 12H9a6 6 0 0 0-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </RailButton>
          <Link href={`/p/${project.slug}`} aria-label="View project" className="flex flex-col items-center gap-1">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 hover:bg-white/25">
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-white" strokeWidth={2} aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 9h8M8 13h8M8 17h5" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-xs font-medium">Project</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function RailButton({ label, onClick, caption, children }: { label: string; onClick: () => void; caption: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex flex-col items-center gap-1">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 hover:bg-white/25">{children}</span>
      <span className="text-xs font-medium">{caption}</span>
    </button>
  );
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 fill-none stroke-current ${up ? "rotate-180" : ""}`} strokeWidth={2.5} aria-hidden="true">
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SoundOff() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-white" strokeWidth={2} aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4zM17 9l4 6M21 9l-4 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SoundOn() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-white" strokeWidth={2} aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4zM17 8a5 5 0 0 1 0 8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
