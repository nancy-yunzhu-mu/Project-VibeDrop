import Link from "next/link";
import { Suspense } from "react";
import { FeedPost } from "@/components/FeedPost";
import { ProjectCard } from "@/components/ProjectCard";
import { listFeed, listProjects } from "@/lib/data";

export default function Home() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="mx-auto w-full max-w-xl space-y-4 lg:mx-0">
        <div className="card flex items-center justify-between gap-4">
          <div>
            <h1 className="font-semibold">Show what you built</h1>
            <p className="text-sm text-neutral-600">Post a 30-second to 3-minute video. It links to your project page.</p>
          </div>
          <Link href="/post/new" className="btn-primary shrink-0">Post a video</Link>
        </div>
        <Suspense fallback={<p className="text-sm text-neutral-500">Loading the feed…</p>}>
          <Feed />
        </Suspense>
      </section>
      <aside className="space-y-4">
        <div className="card text-sm text-neutral-700">
          <p className="font-semibold text-neutral-900">VibeDrop</p>
          <p className="mt-1">A verified record of what builders make, starting with physical AI in London.</p>
        </div>
        <h2 className="text-sm font-semibold text-neutral-700">Projects</h2>
        <Suspense fallback={null}>
          <ProjectList />
        </Suspense>
      </aside>
    </div>
  );
}

async function Feed() {
  const items = await listFeed();
  if (items.length === 0) return <p className="text-sm text-neutral-500">No videos yet. Be the first to post.</p>;
  return <div className="space-y-4">{items.map((item) => <FeedPost key={item.post.id} item={item} />)}</div>;
}

async function ProjectList() {
  const projects = await listProjects();
  return <div className="space-y-3">{projects.slice(0, 5).map((p) => <ProjectCard key={p.id} project={p} />)}</div>;
}
