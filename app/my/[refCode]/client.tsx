"use client";

import { ChangeEvent, FormEvent, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Document } from "@/types/registration";

type InitialFields = {
  name: string;
  email: string;
  phone: string;
  organization: string;
  notes: string;
};

export default function MyRegistrationClient({
  refCode,
  initial,
  documents,
}: {
  refCode: string;
  initial: InitialFields;
  documents: Document[];
}) {
  return (
    <div className="flex flex-col gap-8">
      <EditForm refCode={refCode} initial={initial} />
      <DocumentsSection refCode={refCode} documents={documents} />
    </div>
  );
}

function EditForm({
  refCode,
  initial,
}: {
  refCode: string;
  initial: InitialFields;
}) {
  const [fields, setFields] = useState<InitialFields>(initial);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  function update<K extends keyof InitialFields>(
    key: K,
    value: InitialFields[K],
  ) {
    setFields((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/my/${encodeURIComponent(refCode)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: fields.name,
          email: fields.email,
          phone: fields.phone,
          organization: fields.organization || undefined,
          notes: fields.notes || undefined,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Save failed (${res.status})`);
      }
      setSavedAt(new Date().toLocaleTimeString());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
    >
      <h2 className="text-lg font-semibold">Your details</h2>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Name</span>
        <input
          type="text"
          required
          value={fields.name}
          onChange={(e) => update("name", e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Email</span>
        <input
          type="email"
          required
          value={fields.email}
          onChange={(e) => update("email", e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Phone</span>
        <input
          type="tel"
          required
          value={fields.phone}
          onChange={(e) => update("phone", e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Organization</span>
        <input
          type="text"
          value={fields.organization}
          onChange={(e) => update("organization", e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Notes</span>
        <textarea
          rows={3}
          value={fields.notes}
          onChange={(e) => update("notes", e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </label>

      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">
          {error}
        </div>
      )}
      {savedAt && !error && (
        <div className="rounded-md bg-green-50 border border-green-200 text-green-700 px-3 py-2 text-sm">
          Saved at {savedAt}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="self-start rounded-md bg-black text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function DocumentsSection({
  refCode,
  documents,
}: {
  refCode: string;
  documents: Document[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingDocId, setPendingDocId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function onFilesChange(e: ChangeEvent<HTMLInputElement>) {
    setPendingFiles(Array.from(e.target.files ?? []));
  }

  async function onDelete(docId: string) {
    if (!confirm("Delete this document?")) return;
    setError(null);
    setPendingDocId(docId);
    try {
      const res = await fetch(
        `/api/my/${encodeURIComponent(refCode)}?docId=${encodeURIComponent(
          docId,
        )}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Delete failed (${res.status})`);
      }
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setPendingDocId(null);
    }
  }

  async function onUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const data = new FormData(form);
    const files = data.getAll("documents").filter((f) => f instanceof File);
    if (files.length === 0) {
      setError("Choose at least one file");
      return;
    }
    setUploading(true);
    try {
      const res = await fetch(`/api/my/${encodeURIComponent(refCode)}`, {
        method: "POST",
        body: data,
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Upload failed (${res.status})`);
      }
      form.reset();
      setPendingFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold">Documents</h2>

      {documents.length === 0 ? (
        <p className="text-sm text-gray-500">No documents uploaded yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-gray-100 border border-gray-100 rounded-md">
          {documents.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <div className="flex flex-col min-w-0">
                <a
                  href={`/api/files/${encodeURIComponent(
                    refCode,
                  )}/${encodeURIComponent(d.storedName)}`}
                  className="text-sm font-medium text-blue-700 hover:underline truncate"
                  target="_blank"
                  rel="noreferrer"
                >
                  {d.filename}
                </a>
                <span className="text-xs text-gray-500">
                  {formatSize(d.size)} ·{" "}
                  {new Date(d.uploadedAt).toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDelete(d.id)}
                disabled={pendingDocId === d.id || isPending}
                className="rounded-md border border-red-300 text-red-700 px-3 py-1 text-sm hover:bg-red-50 disabled:opacity-50"
              >
                {pendingDocId === d.id ? "Deleting…" : "Delete"}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={onUpload}
        encType="multipart/form-data"
        className="flex flex-col gap-3 border-t border-gray-100 pt-4"
      >
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-gray-800">Add files</span>
          <input
            ref={fileInputRef}
            id="add-documents"
            type="file"
            name="documents"
            multiple
            onChange={onFilesChange}
            className="sr-only peer"
          />
          <label
            htmlFor="add-documents"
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
              {pendingFiles.length === 0
                ? "Click to choose files"
                : `Add more files (${pendingFiles.length} selected)`}
            </span>
            <span className="text-xs text-gray-500">
              Max 10 MB per file. Any file type.
            </span>
          </label>
          {pendingFiles.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1 rounded-md border border-gray-200 bg-white p-2 text-sm">
              {pendingFiles.map((f, i) => (
                <li
                  key={`${f.name}-${i}`}
                  className="flex justify-between gap-2 px-2 py-1 text-gray-800"
                >
                  <span className="truncate">{f.name}</span>
                  <span className="text-gray-500 whitespace-nowrap">
                    {formatSize(f.size)}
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
          disabled={uploading || pendingFiles.length === 0}
          className="self-start rounded-md bg-black text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
        >
          {uploading
            ? "Uploading…"
            : pendingFiles.length === 0
              ? "Choose files first"
              : `Upload ${pendingFiles.length} file${pendingFiles.length === 1 ? "" : "s"}`}
        </button>
      </form>
    </section>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
