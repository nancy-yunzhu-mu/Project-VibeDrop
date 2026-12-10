import { Suspense } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { listProjects } from "@/lib/data";

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Show what you built. Keep the record.</h1>
        <p className="mt-3 text-neutral-600">
          VibeDrop gives every project a lasting page: a short demo, build time, cost and specs, and a version
          history. Builders choose who sees each layer, and share the page on X. We&apos;re starting with physical AI
          in London.
        </p>
      </section>
      <section>
        <h2 className="mb-4 text-lg font-semibold">Latest projects</h2>
        <Suspense fallback={<p className="text-sm text-neutral-500">Loading projects…</p>}>
          <ProjectGrid />
        </Suspense>
      </section>
    </div>
  );
}

async function ProjectGrid() {
  const projects = await listProjects();
  if (projects.length === 0) return <p className="text-sm text-neutral-500">No projects published yet.</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
    </div>
  );
}
