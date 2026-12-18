"use client";

import { useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignInPage() {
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

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Invalid email or password.");
      setMessage("Welcome back. Redirecting…");
      setTimeout(() => { window.location.href = "/dashboard"; }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell mode="login">
      <form onSubmit={handleSubmit} className="auth-sign-form">
        <label className="auth-field"><span>Email address</span><input className="auth-input" name="email" type="email" required autoComplete="email" /></label>
        <label className="auth-field"><span>Password</span><input className="auth-input" name="password" type="password" required autoComplete="current-password" /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</button>
        <p className="auth-switch">Don’t have an account? <a href="/sign-up">Create one</a></p>
      </form>
      {message && <p className="auth-hint">{message}</p>}
    </AuthShell>
  );
}
