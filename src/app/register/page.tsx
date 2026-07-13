"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "STUDENT",
    restaurantName: "",
  });
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Registration failed");
      return;
    }
    router.push("/login");
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-4 text-2xl font-bold">Register</h1>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input className="w-full rounded-lg border px-3 py-2" placeholder="Name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="w-full rounded-lg border px-3 py-2" type="email" placeholder="Email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="w-full rounded-lg border px-3 py-2" type="password" placeholder="Password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <select className="w-full rounded-lg border px-3 py-2" value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="STUDENT">Student</option>
            <option value="RESTAURANT">Restaurant</option>
          </select>
          {form.role === "RESTAURANT" && (
            <input className="w-full rounded-lg border px-3 py-2" placeholder="Restaurant name"
              value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} />
          )}
          {error && <p className="text-sm text-red-600">{typeof error === "string" ? error : "Failed"}</p>}
          <Button type="submit" className="w-full">Register</Button>
        </form>
        <p className="mt-4 text-sm">
          Have an account? <Link href="/login" className="text-orange-600">Login</Link>
        </p>
      </Card>
    </div>
  );
}
