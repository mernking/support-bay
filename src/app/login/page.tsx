"use client";

import { AuthShell } from "@/components/auth/auth-shell";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setError("That email and password don’t match. Try again.");
        setIsSubmitting(false);
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Sign in couldn’t reach the server. Please try again in a moment.");
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell mode="login">
      <form onSubmit={submit} className="auth-form">
        <label className="auth-field">
          <span>Email address</span>
          <input className="auth-input" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        </label>
        <label className="auth-field">
          <span>Password</span>
          <input className="auth-input" type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" required />
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Log in"}<span>→</span></button>
      </form>
      <p className="auth-switch">New to SupportBay? <Link href="/signup">Create an account</Link></p>
    </AuthShell>
  );
}
