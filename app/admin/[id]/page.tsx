import Link from "next/link";
import { notFound } from "next/navigation";
import { getById } from "@/lib/db";

export const dynamic = "force-dynamic";

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString();
  } catch {
    return iso;
  }
}

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes)) return `${bytes}`;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default async function AdminDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const reg = await getById(id);
  if (!reg) notFound();

  return (
    <main className="flex-1 bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/admin"
            className="text-sm text-blue-600 hover:underline"
          >
            &larr; Back to list
          </Link>
          <a
            href={`/api/admin/tag/${reg.id}`}
            className="inline-flex items-center rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            Download Name Tag PDF
          </a>
        </div>

        <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-gray-900">{reg.name}</h1>
          <p className="mt-1 font-mono text-sm text-gray-600">
            REF: {reg.refCode}
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Email" value={reg.email} />
            <Field label="Phone" value={reg.phone} />
            <Field label="Organization" value={reg.organization ?? "-"} />
            <Field label="Created At" value={formatDate(reg.createdAt)} />
            <Field label="Updated At" value={formatDate(reg.updatedAt)} />
            <Field label="Registration ID" value={reg.id} mono />
          </dl>

          {reg.notes && (
            <div className="mt-6">
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Notes
              </dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm text-gray-900">
                {reg.notes}
              </dd>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Documents ({reg.documents.length})
          </h2>
          {reg.documents.length === 0 ? (
            <p className="mt-2 text-sm text-gray-500">No documents uploaded.</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-200">
              {reg.documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {doc.filename}
                    </p>
                    <p className="text-xs text-gray-500">
                      {doc.mimetype} &middot; {formatSize(doc.size)} &middot;{" "}
                      {formatDate(doc.uploadedAt)}
                    </p>
                  </div>
                  <a
                    href={`/api/admin/files/${reg.id}/${encodeURIComponent(
                      doc.storedName,
                    )}`}
                    className="shrink-0 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-100"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd
        className={`mt-1 text-sm text-gray-900 ${mono ? "font-mono" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}
