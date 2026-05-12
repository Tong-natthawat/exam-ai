import Link from "next/link";
import { listAll } from "@/lib/db";
import LogoutButton from "./LogoutButton";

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

export default async function AdminListPage() {
  const registrations = await listAll();

  return (
    <main className="flex-1 bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Registrations
            </h1>
            <p className="text-sm text-gray-600">
              {registrations.length} total
            </p>
          </div>
          <LogoutButton />
        </header>

        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-700">
                  RefCode
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">
                  Name
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">
                  Email
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">
                  Phone
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">
                  Organization
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">
                  # Files
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">
                  Created At
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {registrations.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    No registrations yet.
                  </td>
                </tr>
              ) : (
                registrations.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-blue-600">
                      <Link
                        href={`/admin/${r.id}`}
                        className="hover:underline"
                      >
                        {r.refCode}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-900">{r.name}</td>
                    <td className="px-4 py-3 text-gray-700">{r.email}</td>
                    <td className="px-4 py-3 text-gray-700">{r.phone}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {r.organization ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {r.documents.length}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(r.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
