import { Suspense } from "react";
import { Reels } from "@/components/Reels";
import { listFeed } from "@/lib/data";

export default function Home() {
  return (
    <main className="flex-1 bg-neutral-950">
      <Suspense fallback={<div className="h-[calc(100dvh-3rem)] bg-neutral-950" />}>
        <Feed />
      </Suspense>
    </main>
  );
}

async function Feed() {
  const items = await listFeed();
  return <Reels items={items} siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"} />;
}
