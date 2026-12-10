import Link from "next/link";
import { TimeAgo } from "./TimeAgo";
import type { FeedItem } from "@/lib/types";
import { VideoFrame } from "./VideoFrame";

export function FeedPost({ item, showProject = true }: { item: FeedItem; showProject?: boolean }) {
  const { post, author, project } = item;
  const initials = author.displayName.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <article className="card space-y-3 p-0 pb-4">
      <header className="flex items-center gap-3 px-4 pt-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-sm font-semibold text-neutral-700" aria-hidden="true">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            <Link href={`/b/${author.handle}`} className="hover:underline">{author.displayName}</Link>
            {author.identityChecked && <span className="ml-2 align-middle text-xs font-normal text-emerald-700">Identity checked</span>}
          </p>
          <p className="text-xs text-neutral-500"><TimeAgo iso={post.createdAt} /></p>
        </div>
      </header>
      <p className="whitespace-pre-line px-4 text-sm leading-relaxed">{post.caption}</p>
      <div className="px-4">
        <VideoFrame src={post.videoUrl} poster={post.posterUrl} duration={post.durationSeconds} label={project.title} />
      </div>
      {showProject && (
        <Link href={`/p/${project.slug}`} className="mx-4 flex items-center justify-between gap-4 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 hover:border-neutral-400">
          <span className="min-w-0">
            <span className="block text-xs uppercase tracking-wide text-neutral-500">{project.kind === "hardware" ? "Physical AI project" : "Software project"}</span>
            <span className="block truncate font-medium">{project.title}</span>
            <span className="block truncate text-xs text-neutral-600">
              {project.buildTimeDays !== undefined && <>Built in {project.buildTimeDays} days</>}
              {project.buildCostGbp !== undefined && <> · £{project.buildCostGbp.toLocaleString("en-GB")}</>}
            </span>
          </span>
          <span className="shrink-0 text-sm font-medium">View project →</span>
        </Link>
      )}
    </article>
  );
}
