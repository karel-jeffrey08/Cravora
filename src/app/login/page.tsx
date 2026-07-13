"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("student@demo.local");
  const [password, setPassword] = useState("password");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) {
      setError("Invalid credentials");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-4 text-2xl font-bold">Login to Cravora</h1>
        <p className="mb-4 text-sm text-gray-600">SMVEC campus lunch delivery</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className="w-full rounded-lg border px-3 py-2"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
          />
          <input
            className="w-full rounded-lg border px-3 py-2"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" className="w-full">Login</Button>
        </form>
        <p className="mt-4 text-sm">
          No account? <Link href="/register" className="text-orange-600">Register</Link>
        </p>
        <div className="mt-4 rounded-lg bg-orange-50 p-3 text-xs text-gray-600">
          Demo: student@demo.local / restaurant@demo.local / admin@demo.local — password: password
        </div>
      </Card>
    </div>
  );
}
