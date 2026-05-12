import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { promises as fs } from "fs";
import path from "path";
import { USER_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

const EXT_TO_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".zip": "application/zip",
};

function contentTypeFor(name: string): string {
  const ext = path.extname(name).toLowerCase();
  return EXT_TO_MIME[ext] ?? "application/octet-stream";
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ refCode: string; name: string }> },
) {
  const { refCode: rawRefCode, name: rawName } = await ctx.params;

  let refCode: string;
  let name: string;
  try {
    refCode = decodeURIComponent(rawRefCode);
    name = decodeURIComponent(rawName);
  } catch {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  if (
    !name ||
    name.includes("..") ||
    name.includes("/") ||
    name.includes("\\") ||
    name.includes("\0")
  ) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }
  if (
    !refCode ||
    refCode.includes("..") ||
    refCode.includes("/") ||
    refCode.includes("\\") ||
    refCode.includes("\0")
  ) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const cookieStore = await cookies();
  const session = cookieStore.get(USER_COOKIE);
  if (!session || session.value !== refCode) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const uploadDir = path.resolve(
    path.join(process.cwd(), "uploads", refCode),
  );
  const target = path.resolve(path.join(uploadDir, name));
  if (!(target === uploadDir || target.startsWith(uploadDir + path.sep))) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  let data: Buffer;
  try {
    data = await fs.readFile(target);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to read file" },
      { status: 500 },
    );
  }

  const mime = contentTypeFor(name);
  const safeName = name.replace(/"/g, "");
  // Bun/Node Buffer is a Uint8Array, which Response accepts as a BodyInit.
  return new Response(new Uint8Array(data), {
    status: 200,
    headers: {
      "content-type": mime,
      "content-length": String(data.byteLength),
      "content-disposition": `inline; filename="${safeName}"`,
      "cache-control": "private, no-store",
    },
  });
}
