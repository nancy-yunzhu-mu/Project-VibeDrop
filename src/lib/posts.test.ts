import { describe, expect, it } from "vitest";
import { checkDuration, formatDuration, timeAgo, videoUrl } from "./posts";

describe("checkDuration", () => {
  it("accepts 30 seconds to 3 minutes", () => {
    expect(checkDuration(30).ok).toBe(true);
    expect(checkDuration(95).ok).toBe(true);
    expect(checkDuration(180).ok).toBe(true);
  });
  it("rejects shorter, longer or unreadable videos", () => {
    expect(checkDuration(29.5).ok).toBe(false);
    expect(checkDuration(181).ok).toBe(false);
    expect(checkDuration(NaN).ok).toBe(false);
  });
});

describe("formatting", () => {
  it("shows minutes and seconds", () => {
    expect(formatDuration(75)).toBe("1:15");
    expect(formatDuration(180)).toBe("3:00");
  });
  it("shows how long ago a post went up", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    expect(timeAgo("2026-12-10T11:15:00Z", now)).toBe("45m");
    expect(timeAgo("2026-12-09T12:00:00Z", now)).toBe("1d");
  });
});

describe("videoUrl", () => {
  it("builds a public storage URL from a bucket path", () => {
    expect(videoUrl("u1/arm.mp4", "https://x.supabase.co")).toBe("https://x.supabase.co/storage/v1/object/public/videos/u1/arm.mp4");
    expect(videoUrl("https://cdn.example/v.mp4", "https://x.supabase.co")).toBe("https://cdn.example/v.mp4");
    expect(videoUrl(undefined, "https://x.supabase.co")).toBeUndefined();
  });
});
