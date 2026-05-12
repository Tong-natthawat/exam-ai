import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getByRefCode } from "@/lib/db";
import { USER_COOKIE } from "@/lib/auth";
import MyRegistrationClient from "./client";

export const dynamic = "force-dynamic";

export default async function MyRegistrationPage({
  params,
}: {
  params: Promise<{ refCode: string }>;
}) {
  const { refCode } = await params;
  const cookieStore = await cookies();
  const session = cookieStore.get(USER_COOKIE);
  if (!session || session.value !== refCode) {
    redirect("/my");
  }

  const reg = await getByRefCode(refCode);
  if (!reg) {
    redirect("/my");
  }

  return (
    <main className="min-h-screen p-8 flex flex-col items-center gap-6">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">My Registration</h1>
            <p className="text-sm text-gray-500">
              Reference code:{" "}
              <code className="font-mono tracking-widest">{reg.refCode}</code>
            </p>
          </div>
          <Link
            href="/"
            className="text-sm text-gray-600 underline hover:text-black"
          >
            Home
          </Link>
        </div>

        <MyRegistrationClient
          refCode={reg.refCode}
          initial={{
            name: reg.name,
            email: reg.email,
            phone: reg.phone,
            organization: reg.organization ?? "",
            notes: reg.notes ?? "",
          }}
          documents={reg.documents}
        />
      </div>
    </main>
  );
}
