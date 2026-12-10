import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignUpPage() {
  return (
    <AuthShell mode="signup">
      <Suspense fallback={<p className="auth-hint">Loading secure sign-up…</p>}>
        <SignUp forceRedirectUrl="/dashboard" signInUrl="/sign-in" />
      </Suspense>
    </AuthShell>
  );
}
