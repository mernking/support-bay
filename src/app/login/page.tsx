"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) setError("Invalid credentials");
    else router.push("/dashboard");
  }

  return (
    <main className="max-w-md mx-auto px-4 py-20">
      <h1 className="text-2xl font-bold">Log in</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full border rounded px-3 py-2" required />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full border rounded px-3 py-2" required />
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button className="w-full bg-pink-500 text-white py-2 rounded font-semibold">Log in</button>
      </form>
      <p className="mt-4 text-sm">No account? <a href="/signup" className="text-pink-500 underline">Sign up</a></p>
    </main>
  );
}