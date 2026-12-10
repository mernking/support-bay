import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignInPage() {
  return (
    <AuthShell mode="login">
      <Suspense fallback={<p className="auth-hint">Loading secure sign-in…</p>}>
        <SignIn forceRedirectUrl="/dashboard" signUpUrl="/sign-up" />
      </Suspense>
    </AuthShell>
  );
}
