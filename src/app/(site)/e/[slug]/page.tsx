import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { getEvent } from "@/lib/data";

export default function EventPage({ params }: PageProps<"/e/[slug]">) {
  return (
    <Suspense fallback={<p className="text-sm text-neutral-500">Loading event…</p>}>
      <EventView params={params} />
    </Suspense>
  );
}

async function EventView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await getEvent(slug);
  if (!found) notFound();
  const { event, host, projects } = found;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        {event.theme && <p className="text-xs uppercase tracking-wide text-neutral-500">{event.theme}</p>}
        <h1 className="text-3xl font-semibold tracking-tight">{event.title}</h1>
        <p className="text-neutral-700">
          {new Date(event.startsAt).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          {event.location && <> · {event.location}</>}
          {host && <> · hosted by {host.displayName}</>}
        </p>
        {event.bookingUrl && (
          <a href={event.bookingUrl} className="btn-secondary" target="_blank" rel="noopener noreferrer">Book a place (host&apos;s page)</a>
        )}
      </header>
      <section>
        <h2 className="mb-3 font-semibold">Projects built on the day</h2>
        {projects.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">Projects appear here as teams submit them.</p>
        )}
      </section>
    </div>
  );
}
