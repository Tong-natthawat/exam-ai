"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function MyLoginPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const refCode = String(form.get("refCode") ?? "").trim();
      const password = String(form.get("password") ?? "");
      const res = await fetch("/api/my/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refCode, password }),
      });
      if (res.status === 401) {
        setError("Invalid reference code or password");
        return;
      }
      if (!res.ok) {
        setError(`Login failed (${res.status})`);
        return;
      }
      const data = (await res.json()) as { refCode?: string };
      if (data?.refCode) {
        router.push(`/my/${data.refCode}`);
        router.refresh();
      } else {
        setError("Unexpected server response");
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center p-8 gap-6">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold mb-1">My Registration</h1>
        <p className="text-gray-600 text-sm mb-6">
          Enter the reference code we gave you and your password.
        </p>
        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
        >
          <label htmlFor="refCode" className="flex flex-col gap-1">
            <span className="text-sm font-medium text-gray-800">
              Reference code
            </span>
            <input
              id="refCode"
              name="refCode"
              type="text"
              required
              autoComplete="off"
              className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono uppercase tracking-widest"
            />
          </label>
          <label htmlFor="password" className="flex flex-col gap-1">
            <span className="text-sm font-medium text-gray-800">Password</span>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2"
            />
          </label>

          {error && (
            <div className="rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-black text-white px-4 py-2 font-medium hover:bg-gray-800 disabled:opacity-50"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
