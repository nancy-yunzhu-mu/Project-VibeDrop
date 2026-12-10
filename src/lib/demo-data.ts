// Sample content shown when Supabase is not configured, so the site runs out of the box.
import type { EventInfo, FundingRound, Post, Profile, Project } from "./types";

export const demoProfiles: Profile[] = [
  {
    id: "demo-ada", handle: "ada-robotics", displayName: "Ada Okafor", role: "builder",
    bio: "Robotics engineer building low-cost manipulators for small warehouses.",
    githubLogin: "ada-robotics", xHandle: "ada_builds", identityChecked: true,
  },
  {
    id: "demo-sam", handle: "sam-builds", displayName: "Sam Patel", role: "builder",
    bio: "Ex-big-tech engineer. Building a voice-controlled drone for site inspections.",
    githubLogin: "sam-builds", identityChecked: true,
  },
  {
    id: "demo-host", handle: "london-physical-ai", displayName: "London Physical AI Club", role: "host",
    bio: "Monthly build days for robotics and embodied AI.", identityChecked: true,
  },
];

export const demoEvents: EventInfo[] = [
  {
    slug: "physical-ai-build-day-1", title: "Physical AI Build Day #1", hostId: "demo-host",
    startsAt: "2026-11-21T10:00:00Z", location: "London", theme: "Physical AI",
    bookingUrl: "https://lu.ma/",
  },
];

export const demoProjects: Project[] = [
  {
    id: "demo-p1", slug: "parcel-sorting-arm", ownerId: "demo-ada", teamIds: [], kind: "hardware",
    title: "Parcel-sorting arm",
    problem: "Small warehouses can't afford robot arms to sort parcels.",
    buildTimeDays: 2, buildCostGbp: 640,
    specs: { Reach: "55 cm", Payload: "1.5 kg", Throughput: "~400 parcels/hour", Vision: "Single RGB camera + open VLA model" },
    toolsUsed: ["LeRobot", "Claude", "Raspberry Pi 5"],
    eventSlug: "physical-ai-build-day-1",
    acceptsPilotRequests: true, published: true,
    versions: [
      { label: "v0.2", notes: "Added suction gripper; 30% faster picks.", releasedAt: "2026-12-05" },
      { label: "v0.1", notes: "Built at Physical AI Build Day #1.", releasedAt: "2026-11-21" },
    ],
    details: {
      writeUp: "A 5-axis arm from off-the-shelf servos, driven by a fine-tuned vision-language-action model.",
      partsList: [{ item: "STS3215 servo", qty: 6 }, { item: "Raspberry Pi 5", qty: 1 }, { item: "USB camera", qty: 1 }],
    },
    private: { repoUrl: "https://github.com/", architecture: "Camera → VLA policy on a laptop GPU → servo controller over USB." },
  },
];

demoProjects.push({
  id: "demo-p2", slug: "inspection-drone", ownerId: "demo-sam", teamIds: [], kind: "hardware",
  title: "Voice-controlled inspection drone",
  problem: "Site managers spend hours on ladders checking roofs and gutters.",
  buildTimeDays: 5, buildCostGbp: 1180,
  specs: { "Flight time": "22 min", Camera: "4K, 3-axis gimbal", Control: "Spoken commands, on-device speech model" },
  toolsUsed: ["PX4", "Whisper", "Claude"],
  eventSlug: "physical-ai-build-day-1",
  acceptsPilotRequests: true, published: true,
  versions: [{ label: "v0.1", notes: "First outdoor flight with voice control.", releasedAt: "2026-11-21" }],
});

// Sample feed. Videos are left out, so the feed shows placeholder frames.
export const demoPosts: Post[] = [
  {
    id: "demo-post-3", authorId: "demo-ada", projectId: "demo-p1",
    caption: "v0.2 is in: a suction gripper replaced the claw and picks are 30% faster. Here it is clearing a mixed tray of 40 parcels.",
    durationSeconds: 94, createdAt: "2026-12-09T17:20:00Z", likeCount: 0, likedByViewer: false,
  },
  {
    id: "demo-post-2", authorId: "demo-sam", projectId: "demo-p2",
    caption: "First outdoor flight with voice control. \"Check the north gutter\" → it plans the route, flies it and flags two blocked downpipes.",
    durationSeconds: 151, createdAt: "2026-12-07T11:05:00Z", likeCount: 0, likedByViewer: false,
  },
  {
    id: "demo-post-1", authorId: "demo-ada", projectId: "demo-p1",
    caption: "Built this at Physical AI Build Day #1: a £640 arm that sorts parcels by reading the labels. Two days, six servos, one camera.",
    durationSeconds: 48, createdAt: "2026-11-21T18:40:00Z", likeCount: 0, likedByViewer: false,
  },
];

export const demoRounds: Record<string, FundingRound[]> = {
  "demo-ada": [{ companyName: "Okafor Robotics", roundName: "Pre-seed", announcedOn: "2026-06-01", confirmedBy: ["Example Ventures"] }],
};
