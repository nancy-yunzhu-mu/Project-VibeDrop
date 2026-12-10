import Link from "next/link";
import { Suspense } from "react";
import { Composer } from "@/components/Composer";
import { getComposerContext } from "@/lib/data";
import { supabaseConfigured } from "@/lib/supabase/server";

export const metadata = { title: "Post a video" };

export default function NewPostPage() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Post a video</h1>
      <p className="text-sm text-neutral-600">
        A vertical video of 30 seconds to 3 minutes, filmed on your phone. Show the problem, the thing working, and how it works. The post
        links to your project page.
      </p>
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading…</p>}>
        <ComposerGate />
      </Suspense>
    </div>
  );
}

async function ComposerGate() {
  if (!supabaseConfigured()) {
    return <p className="locked">Posting is off in demo mode: connect Supabase first (see the README).</p>;
  }
  const ctx = await getComposerContext();
  if (!ctx) return <p className="locked"><Link href="/login" className="underline">Sign in</Link> to post a video.</p>;
  return <Composer userId={ctx.userId} projects={ctx.projects} />;
}
