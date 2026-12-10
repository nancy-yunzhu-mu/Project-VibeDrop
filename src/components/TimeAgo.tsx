"use client";

import { useSyncExternalStore } from "react";
import { timeAgo } from "@/lib/posts";

const subscribe = () => () => {};

/** Relative time ("3h"), worked out in the browser so pages can be prerendered. */
export function TimeAgo({ iso }: { iso: string }) {
  const label = useSyncExternalStore(
    subscribe,
    () => timeAgo(iso),
    () => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
  );
  return <time dateTime={iso}>{label}</time>;
}
