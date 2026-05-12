import { NextResponse, type NextRequest } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getById } from "@/lib/db";

export const runtime = "nodejs";

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json",
  ".zip": "application/zip",
};

function safeName(decoded: string): boolean {
  if (!decoded || decoded.length === 0) return false;
  if (decoded.includes("..")) return false;
  if (decoded.includes("/") || decoded.includes("\\")) return false;
  if (decoded.includes("\0")) return false;
  return true;
}

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string; name: string }> },
) {
  const { id, name } = await ctx.params;

  let decodedName: string;
  try {
    decodedName = decodeURIComponent(name);
  } catch {
    return new NextResponse("Bad Request", { status: 400 });
  }

  if (!safeName(decodedName)) {
    return new NextResponse("Bad Request", { status: 400 });
  }

  const reg = await getById(id);
  if (!reg) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const filePath = path.join(
    process.cwd(),
    "uploads",
    reg.refCode,
    decodedName,
  );

  const uploadsRoot = path.join(process.cwd(), "uploads", reg.refCode);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(uploadsRoot) + path.sep)) {
    return new NextResponse("Bad Request", { status: 400 });
  }

  let data: Buffer;
  try {
    data = await fs.readFile(resolved);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return new NextResponse("Not Found", { status: 404 });
    }
    return new NextResponse("Internal Server Error", { status: 500 });
  }

  const doc = reg.documents.find((d) => d.storedName === decodedName);
  const displayName = doc?.filename ?? decodedName;
  const ext = path.extname(decodedName).toLowerCase();
  const contentType =
    doc?.mimetype || MIME_BY_EXT[ext] || "application/octet-stream";

  const safeDisplay = displayName.replace(/"/g, "");

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(data.byteLength),
      "Content-Disposition": `inline; filename="${safeDisplay}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
