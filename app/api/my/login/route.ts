import { NextResponse } from "next/server";
import { getByRefCode } from "@/lib/db";
import { USER_COOKIE, verifyPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const refCode =
    body && typeof body === "object" && "refCode" in body &&
    typeof (body as { refCode: unknown }).refCode === "string"
      ? (body as { refCode: string }).refCode.trim()
      : "";
  const password =
    body && typeof body === "object" && "password" in body &&
    typeof (body as { password: unknown }).password === "string"
      ? (body as { password: string }).password
      : "";

  if (!refCode || !password) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reg = await getByRefCode(refCode);
  if (!reg) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ok = await verifyPassword(password, reg.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, refCode: reg.refCode });
  res.cookies.set(USER_COOKIE, reg.refCode, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
