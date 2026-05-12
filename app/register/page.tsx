"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import Link from "next/link";

type RegisterResult = { refCode: string };

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export default function RegisterPage() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  function onFilesChange(e: ChangeEvent<HTMLInputElement>) {
    setFiles(Array.from(e.target.files ?? []));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const res = await fetch("/api/register", {
        method: "POST",
        body: form,
      });
      const text = await res.text();
      let data: unknown = null;
      try {
        data = JSON.parse(text);
      } catch {
        // ignore
      }
      if (!res.ok) {
        const fromBody =
          data &&
          typeof data === "object" &&
          "error" in data &&
          typeof (data as { error: unknown }).error === "string"
            ? (data as { error: string }).error
            : null;
        throw new Error(fromBody ?? `Request failed (${res.status})`);
      }
      if (
        !data ||
        typeof data !== "object" ||
        !("refCode" in data) ||
        typeof (data as { refCode: unknown }).refCode !== "string"
      ) {
        throw new Error("Unexpected response from server");
      }
      setResult({ refCode: (data as { refCode: string }).refCode });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyRefCode() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.refCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  if (result) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-8 gap-6">
        <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col gap-4">
          <h1 className="text-2xl font-bold">Registration complete</h1>
          <p className="text-gray-600 text-sm">
            Save this reference code. You will need it together with your
            password to view or edit your registration later.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-2xl font-mono tracking-widest rounded-md bg-gray-100 px-4 py-3 text-center">
              {result.refCode}
            </code>
            <button
              type="button"
              onClick={copyRefCode}
              className="rounded-md border border-gray-300 px-3 py-3 text-sm font-medium hover:bg-gray-50"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <Link
            href="/my"
            className="text-center rounded-md bg-black text-white px-4 py-2 font-medium hover:bg-gray-800"
          >
            Go to My Registration
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center p-8 gap-6">
      <div className="w-full max-w-lg">
        <h1 className="text-2xl font-bold mb-1">Register</h1>
        <p className="text-gray-600 text-sm mb-6">
          Fill in your details. Files are optional and limited to 10 MB each.
        </p>
        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
          encType="multipart/form-data"
        >
          <Field label="Full name" htmlFor="name">
            <input
              id="name"
              name="name"
              type="text"
              required
              className="input"
            />
          </Field>
          <Field label="Email" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              required
              className="input"
            />
          </Field>
          <Field label="Phone" htmlFor="phone">
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              className="input"
            />
          </Field>
          <Field label="Organization (optional)" htmlFor="organization">
            <input
              id="organization"
              name="organization"
              type="text"
              className="input"
            />
          </Field>
          <Field label="Notes (optional)" htmlFor="notes">
            <textarea id="notes" name="notes" rows={3} className="input" />
          </Field>
          <Field label="Password (min 8 chars)" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              className="input"
            />
          </Field>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-gray-800">
              Documents (optional, multiple)
            </span>
            <input
              id="documents"
              name="documents"
              type="file"
              multiple
              onChange={onFilesChange}
              className="sr-only peer"
            />
            <label
              htmlFor="documents"
              className="cursor-pointer flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-400 bg-gray-50 px-4 py-6 text-center hover:bg-gray-100 hover:border-black peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-black"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-7 h-7 text-gray-700"
                aria-hidden="true"
              >
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              <span className="text-sm font-semibold text-gray-900">
                {files.length === 0
                  ? "Click to choose files"
                  : `Add more files (${files.length} selected)`}
              </span>
              <span className="text-xs text-gray-500">
                Max 10 MB per file. Any file type.
              </span>
            </label>
            {files.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1 rounded-md border border-gray-200 bg-white p-2 text-sm">
                {files.map((f, i) => (
                  <li
                    key={`${f.name}-${i}`}
                    className="flex justify-between gap-2 px-2 py-1 text-gray-800"
                  >
                    <span className="truncate">{f.name}</span>
                    <span className="text-gray-500 whitespace-nowrap">
                      {formatBytes(f.size)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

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
            {submitting ? "Submitting…" : "Submit registration"}
          </button>
        </form>
      </div>

      <style>{`
        .input {
          width: 100%;
          border: 1px solid #d1d5db;
          border-radius: 0.375rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          background: white;
        }
        .input:focus {
          outline: 2px solid #111827;
          outline-offset: 1px;
        }
      `}</style>
    </main>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-1">
      <span className="text-sm font-medium text-gray-800">{label}</span>
      {children}
    </label>
  );
}
