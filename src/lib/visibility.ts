import type { Level, Profile, Project } from "./types";

/**
 * Who may see which level of a project.
 * The database enforces the same rules with row-level security
 * (supabase/migrations/0001_init.sql); this mirror decides what the UI offers.
 */
export interface Viewer {
  profile?: Profile;
  approvedPrivateAccess?: boolean; // builder approved this viewer's request
}

export function isTeam(project: Project, viewer: Viewer): boolean {
  const id = viewer.profile?.id;
  return !!id && (project.ownerId === id || project.teamIds.includes(id));
}

export function canView(level: Level, project: Project, viewer: Viewer): boolean {
  if (isTeam(project, viewer)) return true;
  const isAdmin = viewer.profile?.role === "admin";
  switch (level) {
    case "teaser":
      return project.published || isAdmin;
    case "members":
      return (project.published && !!viewer.profile?.identityChecked) || isAdmin;
    case "private":
      return project.published && !!viewer.approvedPrivateAccess;
  }
}

/** The deepest level the viewer can see, or null if the project is hidden from them. */
export function deepestLevel(project: Project, viewer: Viewer): Level | null {
  const order: Level[] = ["private", "members", "teaser"];
  return order.find((l) => canView(l, project, viewer)) ?? null;
}

/** Strip the levels the viewer may not see, so they never reach the browser. */
export function redact(project: Project, viewer: Viewer): Project {
  return {
    ...project,
    details: canView("members", project, viewer) ? project.details : undefined,
    private: canView("private", project, viewer) ? project.private : undefined,
  };
}

/** The "Try it" action a project offers. */
export function tryItAction(project: Project): "link" | "pilot" | null {
  if (project.tryUrl) return "link";
  if (project.kind === "hardware" && project.acceptsPilotRequests) return "pilot";
  return null;
}

export function shareOnXUrl(project: Project, pageUrl: string): string {
  const text = `${project.title}: ${project.problem}`;
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(pageUrl)}`;
}
