"use client";

import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignUpPage() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const name = formData.get("name") as string;
    const username = formData.get("username") as string;

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, username }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Signup failed.");
      setMessage("Account created. Redirecting…");
      setTimeout(() => { window.location.href = "/dashboard"; }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell mode="signup">
      <form onSubmit={handleSubmit} className="auth-sign-form">
        <label className="auth-field"><span>Your name</span><input className="auth-input" name="name" type="text" required autoComplete="name" /></label>
        <label className="auth-field"><span>Username</span><input className="auth-input" name="username" type="text" required minLength={3} maxLength={50} pattern="[a-zA-Z0-9_-]+" autoComplete="username" /></label>
        <label className="auth-field"><span>Email address</span><input className="auth-input" name="email" type="email" required autoComplete="email" /></label>
        <label className="auth-field"><span>Password</span><input className="auth-input" name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating account…" : "Create account"}</button>
        <p className="auth-switch">Already have an account? <a href="/sign-in">Sign in</a></p>
      </form>
      {message && <p className="auth-hint">{message}</p>}
    </AuthShell>
  );
}
