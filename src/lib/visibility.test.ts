import { describe, expect, it } from "vitest";
import { canView, deepestLevel, redact, shareOnXUrl, tryItAction } from "./visibility";
import type { Profile, Project } from "./types";

const owner: Profile = { id: "u1", handle: "ada", displayName: "Ada", role: "builder", identityChecked: true };
const checked: Profile = { id: "u2", handle: "inv", displayName: "Inv", role: "investor", identityChecked: true };
const unchecked: Profile = { id: "u3", handle: "new", displayName: "New", role: "builder", identityChecked: false };

const project: Project = {
  id: "p1", slug: "arm", ownerId: "u1", teamIds: [], kind: "hardware",
  title: "Arm", problem: "Sorting parcels", specs: {}, toolsUsed: [],
  acceptsPilotRequests: true, published: true, versions: [],
  details: { writeUp: "how it works" }, private: { repoUrl: "https://github.com/x/y" },
};

describe("canView", () => {
  it("shows the teaser of a published project to anyone", () => {
    expect(canView("teaser", project, {})).toBe(true);
  });
  it("hides drafts from everyone but the team", () => {
    const draft = { ...project, published: false };
    expect(canView("teaser", draft, { profile: checked })).toBe(false);
    expect(canView("private", draft, { profile: owner })).toBe(true);
  });
  it("shows the members level only to identity-checked users", () => {
    expect(canView("members", project, {})).toBe(false);
    expect(canView("members", project, { profile: unchecked })).toBe(false);
    expect(canView("members", project, { profile: checked })).toBe(true);
  });
  it("shows the private level only after the builder approves", () => {
    expect(canView("private", project, { profile: checked })).toBe(false);
    expect(canView("private", project, { profile: checked, approvedPrivateAccess: true })).toBe(true);
  });
});

describe("redact", () => {
  it("removes levels the viewer cannot see", () => {
    const r = redact(project, {});
    expect(r.details).toBeUndefined();
    expect(r.private).toBeUndefined();
    expect(deepestLevel(project, { profile: checked })).toBe("members");
  });
});

describe("tryItAction", () => {
  it("prefers a live demo link, then pilot requests for hardware", () => {
    expect(tryItAction({ ...project, tryUrl: "https://demo" })).toBe("link");
    expect(tryItAction(project)).toBe("pilot");
    expect(tryItAction({ ...project, acceptsPilotRequests: false })).toBeNull();
  });
});

describe("shareOnXUrl", () => {
  it("links back to the project page", () => {
    const url = shareOnXUrl(project, "https://vibedrop.example/p/arm");
    expect(url).toContain("x.com/intent/post");
    expect(url).toContain(encodeURIComponent("https://vibedrop.example/p/arm"));
  });
});
