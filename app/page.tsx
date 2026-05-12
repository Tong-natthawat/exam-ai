import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 gap-6">
      <h1 className="text-3xl font-bold">Event Registration</h1>
      <p className="text-gray-600 text-center max-w-md">
        Welcome. Register for the event, view or edit your submission, or sign
        in as an administrator.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
        <Link
          href="/register"
          className="flex-1 text-center rounded-md bg-black text-white px-4 py-3 font-medium hover:bg-gray-800"
        >
          Register
        </Link>
        <Link
          href="/my"
          className="flex-1 text-center rounded-md border border-black px-4 py-3 font-medium hover:bg-gray-100"
        >
          My Registration
        </Link>
        <Link
          href="/admin"
          className="flex-1 text-center rounded-md border border-gray-300 px-4 py-3 font-medium text-gray-700 hover:bg-gray-50"
        >
          Admin
        </Link>
      </div>
    </main>
  );
}
