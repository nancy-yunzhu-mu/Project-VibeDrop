import "server-only";
import { demoEvents, demoPosts, demoProfiles, demoProjects, demoRounds } from "./demo-data";
import { videoUrl } from "./posts";
import { createClient, supabaseConfigured } from "./supabase/server";
import type { EventInfo, FeedItem, FundingRound, Post, Profile, Project } from "./types";
import { redact, type Viewer } from "./visibility";

// Data access layer. With Supabase configured it reads as the signed-in user,
// so row-level security decides what comes back; `redact` is a second guard.
// Without Supabase it serves the sample content in demo-data.ts.

/* eslint-disable @typescript-eslint/no-explicit-any */

function toProfile(r: any): Profile {
  return {
    id: r.id, handle: r.handle, displayName: r.display_name, role: r.role, bio: r.bio ?? undefined,
    githubLogin: r.github_login ?? undefined, linkedinUrl: r.linkedin_url ?? undefined,
    xHandle: r.x_handle ?? undefined, identityChecked: !!r.identity_checked_at,
  };
}

function toProject(r: any): Project {
  const details = Array.isArray(r.project_details) ? r.project_details[0] : r.project_details;
  const priv = Array.isArray(r.project_private) ? r.project_private[0] : r.project_private;
  return {
    id: r.id, slug: r.slug, ownerId: r.owner_id,
    teamIds: (r.project_members ?? []).map((m: any) => m.profile_id),
    kind: r.kind, title: r.title, problem: r.problem,
    teaserVideoUrl: r.teaser_video_url ?? undefined,
    buildTimeDays: r.build_time_days ?? undefined, buildCostGbp: r.build_cost_gbp ?? undefined,
    specs: r.specs ?? {}, toolsUsed: r.tools_used ?? [],
    eventSlug: r.events?.slug ?? undefined,
    tryUrl: r.try_url ?? undefined, acceptsPilotRequests: r.accepts_pilot_requests, published: r.published,
    versions: (r.project_versions ?? [])
      .map((v: any) => ({ label: v.label, notes: v.notes ?? undefined, releasedAt: v.released_at }))
      .sort((a: any, b: any) => b.releasedAt.localeCompare(a.releasedAt)),
    details: details
      ? { demoVideoUrl: details.demo_video_url ?? undefined, writeUp: details.write_up ?? undefined, partsList: details.parts_list ?? undefined }
      : undefined,
    private: priv ? { repoUrl: priv.repo_url ?? undefined, architecture: priv.architecture ?? undefined } : undefined,
  };
}

const PROJECT_SELECT =
  "*, project_details(*), project_private(*), project_versions(*), project_members(profile_id), events(slug)";

export async function getViewer(projectId?: string): Promise<Viewer> {
  if (!supabaseConfigured()) return {};
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return {};
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle();
  let approvedPrivateAccess = false;
  if (projectId) {
    const { data } = await supabase
      .from("access_requests").select("status")
      .eq("project_id", projectId).eq("requester_id", auth.user.id).maybeSingle();
    approvedPrivateAccess = data?.status === "approved";
  }
  return { profile: profile ? toProfile(profile) : undefined, approvedPrivateAccess };
}

export async function getProject(slug: string): Promise<{ project: Project; viewer: Viewer } | null> {
  if (!supabaseConfigured()) {
    const p = demoProjects.find((x) => x.slug === slug);
    // Demo mode shows every level so the full page can be previewed.
    return p ? { project: p, viewer: { approvedPrivateAccess: true, profile: { ...demoProfiles[0] } } } : null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("projects").select(PROJECT_SELECT).eq("slug", slug).maybeSingle();
  if (!data) return null;
  const project = toProject(data);
  const viewer = await getViewer(project.id);
  return { project: redact(project, viewer), viewer };
}

export async function recordView(projectId: string, viewer: Viewer, level: "teaser" | "members" | "private") {
  if (!supabaseConfigured()) return;
  const supabase = await createClient();
  await supabase.from("project_views").insert({ project_id: projectId, viewer_id: viewer.profile?.id ?? null, level });
}

export async function listProjects(): Promise<Project[]> {
  if (!supabaseConfigured()) return demoProjects;
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects").select(PROJECT_SELECT).eq("published", true)
    .order("created_at", { ascending: false }).limit(24);
  return (data ?? []).map((r) => redact(toProject(r), {}));
}

export async function getProfile(handle: string): Promise<{ profile: Profile; projects: Project[]; rounds: FundingRound[] } | null> {
  if (!supabaseConfigured()) {
    const profile = demoProfiles.find((p) => p.handle === handle);
    if (!profile) return null;
    return {
      profile,
      projects: demoProjects.filter((p) => p.ownerId === profile.id || p.teamIds.includes(profile.id)),
      rounds: demoRounds[profile.id] ?? [],
    };
  }
  const supabase = await createClient();
  const { data: row } = await supabase.from("profiles").select("*").eq("handle", handle).maybeSingle();
  if (!row) return null;
  const profile = toProfile(row);
  const { data: projects } = await supabase
    .from("projects").select(PROJECT_SELECT).eq("owner_id", profile.id).eq("published", true);
  // Only rounds with at least one investor confirmation are returned to the public (RLS).
  const { data: rounds } = await supabase
    .from("funding_rounds")
    .select("company_name, round_name, announced_on, round_confirmations(confirmed_at, profiles(display_name))")
    .eq("founder_id", profile.id);
  return {
    profile,
    projects: (projects ?? []).map((r) => redact(toProject(r), {})),
    rounds: (rounds ?? [])
      .map((r: any) => ({
        companyName: r.company_name, roundName: r.round_name, announcedOn: r.announced_on ?? undefined,
        confirmedBy: (r.round_confirmations ?? [])
          .filter((c: any) => c.confirmed_at)
          .map((c: any) => c.profiles?.display_name)
          .filter(Boolean),
      }))
      .filter((r) => r.confirmedBy.length > 0),
  };
}

export async function getEvent(slug: string): Promise<{ event: EventInfo; host?: Profile; projects: Project[] } | null> {
  if (!supabaseConfigured()) {
    const event = demoEvents.find((e) => e.slug === slug);
    if (!event) return null;
    return {
      event,
      host: demoProfiles.find((p) => p.id === event.hostId),
      projects: demoProjects.filter((p) => p.eventSlug === slug),
    };
  }
  const supabase = await createClient();
  const { data: e } = await supabase.from("events").select("*, profiles(*)").eq("slug", slug).maybeSingle();
  if (!e) return null;
  const { data: projects } = await supabase
    .from("projects").select(PROJECT_SELECT).eq("event_id", e.id).eq("published", true);
  return {
    event: {
      slug: e.slug, title: e.title, hostId: e.host_id, startsAt: e.starts_at,
      location: e.location ?? undefined, bookingUrl: e.booking_url ?? undefined, theme: e.theme ?? undefined,
    },
    host: e.profiles ? toProfile(e.profiles) : undefined,
    projects: (projects ?? []).map((r) => redact(toProject(r), {})),
  };
}

// ---------------------------------------------------------------------------
// Video feed
// ---------------------------------------------------------------------------

const FEED_SELECT =
  "*, profiles!posts_author_id_fkey(*), projects(slug, title, problem, kind, build_time_days, build_cost_gbp), post_likes(count)";

function toFeedItem(r: any, liked: Set<string> = new Set()): FeedItem {
  const post: Post = {
    id: r.id, authorId: r.author_id, projectId: r.project_id,
    videoUrl: videoUrl(r.video_path), posterUrl: videoUrl(r.poster_path),
    caption: r.caption, durationSeconds: Number(r.duration_seconds), createdAt: r.created_at,
    likeCount: r.post_likes?.[0]?.count ?? 0, likedByViewer: liked.has(r.id),
  };
  const pr = r.projects;
  return {
    post,
    author: toProfile(r.profiles),
    project: {
      slug: pr.slug, title: pr.title, problem: pr.problem, kind: pr.kind,
      buildTimeDays: pr.build_time_days ?? undefined, buildCostGbp: pr.build_cost_gbp ?? undefined,
    },
  };
}

function demoFeed(posts: Post[]): FeedItem[] {
  return posts.flatMap((post) => {
    const author = demoProfiles.find((p) => p.id === post.authorId);
    const project = demoProjects.find((p) => p.id === post.projectId);
    return author && project ? [{ post, author, project }] : [];
  });
}

/** Which of these posts the signed-in user has liked. */
async function likedSet(supabase: Awaited<ReturnType<typeof createClient>>, postIds: string[]): Promise<Set<string>> {
  if (postIds.length === 0) return new Set();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Set();
  const { data } = await supabase.from("post_likes").select("post_id").eq("profile_id", auth.user.id).in("post_id", postIds);
  return new Set((data ?? []).map((l) => l.post_id));
}

/** Newest posts first, across all published projects. */
export async function listFeed(limit = 30): Promise<FeedItem[]> {
  if (!supabaseConfigured()) return demoFeed(demoPosts).slice(0, limit);
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select(FEED_SELECT).order("created_at", { ascending: false }).limit(limit);
  const liked = await likedSet(supabase, (data ?? []).map((r) => r.id));
  return (data ?? []).map((r) => toFeedItem(r, liked));
}

export async function listProjectPosts(projectId: string): Promise<FeedItem[]> {
  if (!supabaseConfigured()) return demoFeed(demoPosts.filter((p) => p.projectId === projectId));
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts").select(FEED_SELECT).eq("project_id", projectId).order("created_at", { ascending: false });
  return (data ?? []).map((r) => toFeedItem(r));
}

/** The signed-in builder and the projects they can post about. */
export async function getComposerContext(): Promise<{ userId: string; projects: { id: string; title: string }[] } | null> {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: owned } = await supabase.from("projects").select("id, title").eq("owner_id", auth.user.id);
  const { data: member } = await supabase
    .from("project_members").select("projects(id, title)").eq("profile_id", auth.user.id);
  const all = [...(owned ?? []), ...(member ?? []).map((m: any) => m.projects).filter(Boolean)];
  const unique = [...new Map(all.map((p: any) => [p.id, { id: p.id, title: p.title }])).values()];
  return { userId: auth.user.id, projects: unique };
}
