export type Role = "builder" | "host" | "investor" | "admin";
export type Level = "teaser" | "members" | "private";

export interface Profile {
  id: string;
  handle: string;
  displayName: string;
  role: Role;
  bio?: string;
  githubLogin?: string;
  linkedinUrl?: string;
  xHandle?: string;
  identityChecked: boolean;
}

export interface ProjectVersion {
  label: string;
  notes?: string;
  releasedAt: string; // ISO date
}

export interface Project {
  id: string;
  slug: string;
  ownerId: string;
  teamIds: string[];
  kind: "software" | "hardware";
  title: string;
  problem: string;
  teaserVideoUrl?: string;
  buildTimeDays?: number;
  buildCostGbp?: number;
  specs: Record<string, string>;
  toolsUsed: string[];
  eventSlug?: string;
  tryUrl?: string;
  acceptsPilotRequests: boolean;
  published: boolean;
  versions: ProjectVersion[];
  // Deeper levels: only present when the viewer may see them.
  details?: { demoVideoUrl?: string; writeUp?: string; partsList?: { item: string; qty: number }[] };
  private?: { repoUrl?: string; architecture?: string };
}

export interface FundingRound {
  companyName: string;
  roundName: string;
  announcedOn?: string;
  confirmedBy: string[]; // investor display names; only confirmed rounds are ever shown
}

export interface EventInfo {
  slug: string;
  title: string;
  hostId: string;
  startsAt: string;
  location?: string;
  bookingUrl?: string;
  theme?: string;
}

export interface Post {
  id: string;
  authorId: string;
  projectId: string;
  videoUrl?: string; // absent in demo mode: a placeholder frame is shown
  posterUrl?: string;
  caption: string;
  durationSeconds: number;
  createdAt: string; // ISO
  likeCount: number;
  likedByViewer: boolean;
}

/** A post with what the feed needs to show alongside it. */
export interface FeedItem {
  post: Post;
  author: Profile;
  project: Pick<Project, "slug" | "title" | "problem" | "kind" | "buildTimeDays" | "buildCostGbp">;
}
