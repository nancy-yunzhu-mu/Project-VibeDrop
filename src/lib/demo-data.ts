// Sample content shown when Supabase is not configured, so the site runs out of the box.
import type { EventInfo, FundingRound, Profile, Project } from "./types";

export const demoProfiles: Profile[] = [
  {
    id: "demo-ada", handle: "ada-robotics", displayName: "Ada Okafor", role: "builder",
    bio: "Robotics engineer building low-cost manipulators for small warehouses.",
    githubLogin: "ada-robotics", xHandle: "ada_builds", identityChecked: true,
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

export const demoRounds: Record<string, FundingRound[]> = {
  "demo-ada": [{ companyName: "Okafor Robotics", roundName: "Pre-seed", announcedOn: "2026-06-01", confirmedBy: ["Example Ventures"] }],
};
