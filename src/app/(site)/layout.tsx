// Standard pages: a centred, padded column. The home feed sits outside this group so it can fill the screen.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">{children}</main>;
}
