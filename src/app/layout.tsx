import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "VibeDrop", template: "%s · VibeDrop" },
  description: "A verified record of what builders make, starting with physical AI in London.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="h-12 shrink-0 border-b border-neutral-200 bg-white">
          <nav className="mx-auto flex h-full max-w-5xl items-center justify-between px-5">
            <Link href="/" className="font-semibold">VibeDrop</Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/post/new" className="font-medium text-neutral-900 hover:underline">Post a video</Link>
              <Link href="/login" className="text-neutral-600 hover:text-neutral-900">Sign in</Link>
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
