"use client";

import { AuthShell } from "@/components/auth/auth-shell";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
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
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, email, password }),
      });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error ?? "We couldn’t create your account. Please check your details.");
        setIsSubmitting(false);
        return;
      }
      router.push("/login");
    } catch {
      setError("We couldn’t reach the server. Check your connection and try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell mode="signup">
      <form onSubmit={submit} className="auth-form">
        <label className="auth-field">
          <span>Your name</span>
          <input className="auth-input" type="text" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sam Rivera" required maxLength={100} />
        </label>
        <label className="auth-field">
          <span>Page username</span>
          <input className="auth-input" type="text" name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="sam-rivera" required minLength={3} maxLength={50} pattern="[a-zA-Z0-9_-]+" title="Use 3–50 letters, numbers, hyphens, or underscores." />
          <small className="auth-hint">supportbay.com/u/{username.trim().toLowerCase() || "your-name"} · letters, numbers, - and _</small>
        </label>
        <label className="auth-field">
          <span>Email address</span>
          <input className="auth-input" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        </label>
        <label className="auth-field">
          <span>Password</span>
          <input className="auth-input" type="password" name="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" required minLength={8} maxLength={100} />
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating your page…" : "Create your account"}<span>→</span></button>
      </form>
      <p className="auth-switch">Already have an account? <Link href="/login">Log in</Link></p>
    </AuthShell>
  );
}
