import Link from "next/link";
import type { Project } from "@/lib/types";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link href={`/p/${project.slug}`} className="card block hover:border-neutral-400">
      <p className="text-xs uppercase tracking-wide text-neutral-500">{project.kind === "hardware" ? "Physical AI" : "Software"}</p>
      <h3 className="mt-1 font-semibold">{project.title}</h3>
      <p className="mt-1 text-sm text-neutral-600">{project.problem}</p>
      <p className="mt-3 text-xs text-neutral-500">
        {project.buildTimeDays !== undefined && <>Built in {project.buildTimeDays} days</>}
        {project.buildCostGbp !== undefined && <> · £{project.buildCostGbp.toLocaleString("en-GB")}</>}
      </p>
    </Link>
  );
}
