import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { promises as fs } from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { z } from "zod";
import {
  addDocuments,
  getByRefCode,
  removeDocument,
  update,
} from "@/lib/db";
import { USER_COOKIE } from "@/lib/auth";
import type { Document } from "@/types/registration";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const PatchSchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(1).optional(),
  organization: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_");
  return cleaned.length > 0 ? cleaned : "file";
}

async function authorize(
  refCode: string,
): Promise<
  | { ok: true; registration: NonNullable<Awaited<ReturnType<typeof getByRefCode>>> }
  | { ok: false; response: NextResponse }
> {
  const cookieStore = await cookies();
  const session = cookieStore.get(USER_COOKIE);
  if (!session || session.value !== refCode) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const reg = await getByRefCode(refCode);
  if (!reg) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Not found" }, { status: 404 }),
    };
  }
  return { ok: true, registration: reg };
}

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ refCode: string }> },
) {
  const { refCode } = await ctx.params;
  const auth = await authorize(refCode);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const patch: Parameters<typeof update>[1] = {};
  const { name, email, phone, organization, notes } = parsed.data;
  if (typeof name === "string") patch.name = name;
  if (typeof email === "string") patch.email = email;
  if (typeof phone === "string") patch.phone = phone;
  if (organization !== undefined)
    patch.organization = organization === null ? undefined : organization || undefined;
  if (notes !== undefined)
    patch.notes = notes === null ? undefined : notes || undefined;

  const updated = await update(auth.registration.id, patch);
  return NextResponse.json({ ok: true, registration: updated });
}

export async function POST(
  request: Request,
  ctx: { params: Promise<{ refCode: string }> },
) {
  const { refCode } = await ctx.params;
  const auth = await authorize(refCode);
  if (!auth.ok) return auth.response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data" },
      { status: 400 },
    );
  }

  const fileEntries = form.getAll("documents").filter(
    (v): v is File => typeof v === "object" && v !== null && "arrayBuffer" in v,
  );

  for (const file of fileEntries) {
    if (file.size === 0) continue;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File "${file.name}" exceeds 10 MB limit` },
        { status: 413 },
      );
    }
  }

  const uploadDir = path.join(process.cwd(), "uploads", refCode);
  await fs.mkdir(uploadDir, { recursive: true });

  const docs: Document[] = [];
  for (const file of fileEntries) {
    if (file.size === 0) continue;
    const sanitized = sanitizeFilename(file.name);
    const storedName = `${nanoid(8)}-${sanitized}`;
    const dest = path.join(uploadDir, storedName);
    const buf = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(dest, buf);
    docs.push({
      id: nanoid(12),
      filename: file.name,
      storedName,
      mimetype: file.type || "application/octet-stream",
      size: file.size,
      uploadedAt: new Date().toISOString(),
    });
  }

  if (docs.length === 0) {
    return NextResponse.json(
      { error: "No files provided" },
      { status: 400 },
    );
  }

  const updated = await addDocuments(auth.registration.id, docs);
  return NextResponse.json({ ok: true, registration: updated });
}

export async function DELETE(
  request: Request,
  ctx: { params: Promise<{ refCode: string }> },
) {
  const { refCode } = await ctx.params;
  const auth = await authorize(refCode);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const docId = url.searchParams.get("docId");
  if (!docId) {
    return NextResponse.json(
      { error: "Missing docId" },
      { status: 400 },
    );
  }

  const doc = auth.registration.documents.find((d) => d.id === docId);
  if (!doc) {
    return NextResponse.json(
      { error: "Document not found" },
      { status: 404 },
    );
  }

  // Best-effort unlink. Resolve and confirm the resulting path stays inside
  // the registration's upload directory to avoid accidental escapes.
  try {
    const uploadDir = path.resolve(
      path.join(process.cwd(), "uploads", refCode),
    );
    const target = path.resolve(path.join(uploadDir, doc.storedName));
    if (target.startsWith(uploadDir + path.sep) || target === uploadDir) {
      await fs.unlink(target).catch(() => undefined);
    }
  } catch {
    // ignore filesystem errors – we still remove the db record
  }

  const updated = await removeDocument(auth.registration.id, docId);
  return NextResponse.json({ ok: true, registration: updated });
}
