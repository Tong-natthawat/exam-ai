import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { nanoid } from "nanoid";
import { z } from "zod";
import { addDocuments, create } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { generateUniqueRefCode } from "@/lib/refcode";
import type { Document } from "@/types/registration";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const RegisterSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("A valid email is required"),
  phone: z.string().trim().min(1, "Phone is required"),
  organization: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_");
  return cleaned.length > 0 ? cleaned : "file";
}

function getStringField(form: FormData, key: string): string | undefined {
  const v = form.get(key);
  if (v == null) return undefined;
  if (typeof v !== "string") return undefined;
  return v;
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data" },
      { status: 400 },
    );
  }

  const parsed = RegisterSchema.safeParse({
    name: getStringField(form, "name") ?? "",
    email: getStringField(form, "email") ?? "",
    phone: getStringField(form, "phone") ?? "",
    organization: getStringField(form, "organization") || undefined,
    notes: getStringField(form, "notes") || undefined,
    password: getStringField(form, "password") ?? "",
  });

  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first?.message ?? "Invalid input" },
      { status: 400 },
    );
  }
  const data = parsed.data;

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

  const refCode = await generateUniqueRefCode();
  const passwordHash = await hashPassword(data.password);

  const reg = await create({
    refCode,
    passwordHash,
    name: data.name,
    email: data.email,
    phone: data.phone,
    organization: data.organization,
    notes: data.notes,
  });

  const docs: Document[] = [];
  for (const file of fileEntries) {
    if (file.size === 0) continue;
    const sanitized = sanitizeFilename(file.name);
    const pathname = `${refCode}/${nanoid(8)}-${sanitized}`;
    const blob = await put(pathname, file, {
      access: "public",
      addRandomSuffix: false,
      contentType: file.type || "application/octet-stream",
    });
    docs.push({
      id: nanoid(12),
      filename: file.name,
      url: blob.url,
      pathname: blob.pathname,
      mimetype: file.type || "application/octet-stream",
      size: file.size,
      uploadedAt: new Date().toISOString(),
    });
  }

  if (docs.length > 0) {
    await addDocuments(reg.id, docs);
  }

  return NextResponse.json({ refCode }, { status: 201 });
}
