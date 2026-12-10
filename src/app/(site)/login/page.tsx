import { SignInWithGitHub } from "./SignInWithGitHub";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="text-sm text-neutral-600">
        Builders sign in with GitHub. Your GitHub history is part of how we check your identity.
      </p>
      {configured ? (
        <SignInWithGitHub />
      ) : (
        <p className="locked">Sign-in is off: Supabase isn&apos;t configured yet. See the README.</p>
      )}
    </div>
  );
}
