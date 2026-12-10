import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RequestAccess } from "@/components/RequestAccess";
import { ReelThumb } from "@/components/ReelThumb";
import { PilotRequest, TryItLink } from "@/components/TryIt";
import { getProject, listProjectPosts, recordView } from "@/lib/data";
import { canView, deepestLevel, shareOnXUrl, tryItAction } from "@/lib/visibility";

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const found = await getProject(slug);
  if (!found) return { title: "Project not found" };
  const { project } = found;
  return {
    title: project.title,
    description: project.problem,
    openGraph: { title: project.title, description: project.problem, type: "article" },
    twitter: { card: "summary_large_image", title: project.title, description: project.problem },
  };
}

export default function ProjectPage({ params }: PageProps<"/p/[slug]">) {
  return (
    <Suspense fallback={<p className="text-sm text-neutral-500">Loading project…</p>}>
      <ProjectView params={params} />
    </Suspense>
  );
}

async function ProjectView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await getProject(slug);
  if (!found) notFound();
  const { project, viewer } = found;

  const level = deepestLevel(project, viewer);
  if (level) await recordView(project.id, viewer, level);

  const pageUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/p/${project.slug}`;
  const action = tryItAction(project);
  const posts = await listProjectPosts(project.id);

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs uppercase tracking-wide text-neutral-500">
          {project.kind === "hardware" ? "Physical AI" : "Software"}
          {project.eventSlug && <> · built at <Link href={`/e/${project.eventSlug}`} className="underline">this event</Link></>}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{project.title}</h1>
        <p className="text-lg text-neutral-700">{project.problem}</p>
        <div className="flex flex-wrap items-start gap-3">
          {action === "link" && project.tryUrl && <TryItLink url={project.tryUrl} />}
          {action === "pilot" && <div className="w-full max-w-md sm:w-auto"><PilotRequest projectId={project.id} /></div>}
          <a href={shareOnXUrl(project, pageUrl)} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            Share on X
          </a>
        </div>
      </header>

      {posts.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Videos</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {posts.map((item) => <ReelThumb key={item.post.id} item={item} />)}
          </div>
        </section>
      )}

      {project.teaserVideoUrl && (
        <video src={project.teaserVideoUrl} controls className="w-full rounded-xl border border-neutral-200" />
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <Fact label="Build time" value={project.buildTimeDays !== undefined ? `${project.buildTimeDays} days` : "—"} />
        <Fact label="Build cost" value={project.buildCostGbp !== undefined ? `£${project.buildCostGbp.toLocaleString("en-GB")}` : "—"} />
        <Fact label="Tools" value={project.toolsUsed.join(", ") || "—"} />
      </section>

      {Object.keys(project.specs).length > 0 && (
        <section className="card">
          <h2 className="mb-3 font-semibold">Specifications</h2>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {Object.entries(project.specs).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-neutral-100 pb-1">
                <dt className="text-neutral-500">{k}</dt><dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-semibold">Full demo and how it works</h2>
        {canView("members", project, viewer) && project.details ? (
          <div className="card space-y-4">
            {project.details.demoVideoUrl && <video src={project.details.demoVideoUrl} controls className="w-full rounded-lg" />}
            {project.details.writeUp && <p className="text-sm leading-relaxed">{project.details.writeUp}</p>}
            {project.details.partsList && (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-neutral-500"><th>Part</th><th className="text-right">Qty</th></tr></thead>
                <tbody>
                  {project.details.partsList.map((p) => (
                    <tr key={p.item} className="border-t border-neutral-100"><td>{p.item}</td><td className="text-right">{p.qty}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <p className="locked">Visible to signed-in, identity-checked members. <Link href="/login" className="underline">Sign in</Link></p>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">Code and architecture</h2>
        {canView("private", project, viewer) && project.private ? (
          <div className="card space-y-2 text-sm">
            {project.private.architecture && <p>{project.private.architecture}</p>}
            {project.private.repoUrl && <a href={project.private.repoUrl} className="underline">Repository</a>}
          </div>
        ) : (
          <div className="locked space-y-3">
            <p>Shared on request. The builder approves each request.</p>
            {viewer.profile?.identityChecked && <RequestAccess projectId={project.id} />}
          </div>
        )}
      </section>

      {project.versions.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Version history</h2>
          <ol className="space-y-3 border-l border-neutral-200 pl-5">
            {project.versions.map((v) => (
              <li key={v.label}>
                <p className="text-sm font-medium">{v.label} <span className="font-normal text-neutral-500">· {formatDate(v.releasedAt)}</span></p>
                {v.notes && <p className="text-sm text-neutral-600">{v.notes}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-xs uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
