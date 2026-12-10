import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { getProfile } from "@/lib/data";

export default function BuilderPage({ params }: PageProps<"/b/[handle]">) {
  return (
    <Suspense fallback={<p className="text-sm text-neutral-500">Loading profile…</p>}>
      <BuilderView params={params} />
    </Suspense>
  );
}

async function BuilderView({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const found = await getProfile(handle);
  if (!found) notFound();
  const { profile, projects, rounds } = found;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{profile.displayName}</h1>
        {profile.bio && <p className="text-neutral-700">{profile.bio}</p>}
        <div className="flex flex-wrap gap-2">
          {profile.identityChecked && <span className="badge">Identity checked</span>}
          {rounds.length > 0 && <span className="badge">Investor confirmed</span>}
        </div>
        <p className="space-x-3 text-sm text-neutral-600">
          {profile.githubLogin && <a className="underline" href={`https://github.com/${profile.githubLogin}`}>GitHub</a>}
          {profile.xHandle && <a className="underline" href={`https://x.com/${profile.xHandle}`}>X</a>}
          {profile.linkedinUrl && <a className="underline" href={profile.linkedinUrl}>LinkedIn</a>}
        </p>
      </header>

      {rounds.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Funding rounds confirmed by investors</h2>
          <ul className="space-y-2 text-sm">
            {rounds.map((r) => (
              <li key={`${r.companyName}-${r.roundName}`} className="card">
                <span className="font-medium">{r.companyName}</span> · {r.roundName}
                <span className="text-neutral-500"> · confirmed by {r.confirmedBy.join(", ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-semibold">Projects</h2>
        {projects.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">No published projects yet.</p>
        )}
      </section>
    </div>
  );
}
