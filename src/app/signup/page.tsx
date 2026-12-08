"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, username, email, password }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? "Signup failed");
      return;
    }
    router.push("/login");
  }

  return (
    <main className="max-w-md mx-auto px-4 py-20">
      <h1 className="text-2xl font-bold">Create account</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="w-full border rounded px-3 py-2" required />
        <div>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username (for your page)"
            className="w-full border rounded px-3 py-2"
            required
            minLength={3}
            maxLength={50}
            pattern="[a-zA-Z0-9_-]+"
            title="Use 3–50 letters, numbers, hyphens, or underscores."
            autoCapitalize="none"
            autoCorrect="off"
          />
          <p className="mt-1 text-xs text-gray-500">Your page address: supportbay.com/u/{username.trim().toLowerCase() || "username"}. Use 3–50 letters, numbers, hyphens, or underscores.</p>
        </div>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full border rounded px-3 py-2" required />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full border rounded px-3 py-2" required minLength={8} />
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button className="w-full bg-pink-500 text-white py-2 rounded font-semibold">Sign up</button>
      </form>
      <p className="mt-4 text-sm">Already have an account? <a href="/login" className="text-pink-500 underline">Log in</a></p>
    </main>
  );
}
