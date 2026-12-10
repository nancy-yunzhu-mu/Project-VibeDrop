"use client";

import { createClient } from "@/lib/supabase/client";

export function SignInWithGitHub() {
  async function signIn() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }
  return (
    <button type="button" onClick={signIn} className="btn-primary w-full">
      Continue with GitHub
    </button>
  );
}
