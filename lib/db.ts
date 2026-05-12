import { put, list } from "@vercel/blob";
import { nanoid } from "nanoid";
import type { Document, Registration } from "@/types/registration";

const DB_PATHNAME = "db.json";

type DbShape = { registrations: Registration[] };

let cachedUrl: string | null = null;

function ensureToken(): void {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      "BLOB_READ_WRITE_TOKEN is not set — create a Vercel Blob store and connect it to this project",
    );
  }
}

async function resolveDbUrl(): Promise<string | null> {
  if (cachedUrl) return cachedUrl;
  ensureToken();
  const { blobs } = await list({ prefix: DB_PATHNAME, limit: 1 });
  const found = blobs.find((b) => b.pathname === DB_PATHNAME);
  if (found) {
    cachedUrl = found.url;
    return found.url;
  }
  return null;
}

async function readDb(): Promise<DbShape> {
  const url = await resolveDbUrl();
  if (!url) return { registrations: [] };
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return { registrations: [] };
  try {
    return (await res.json()) as DbShape;
  } catch {
    return { registrations: [] };
  }
}

async function writeDb(db: DbShape): Promise<void> {
  ensureToken();
  const blob = await put(DB_PATHNAME, JSON.stringify(db), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
  cachedUrl = blob.url;
}

export async function listAll(): Promise<Registration[]> {
  const db = await readDb();
  return [...db.registrations].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export async function getById(id: string): Promise<Registration | null> {
  const db = await readDb();
  return db.registrations.find((r) => r.id === id) ?? null;
}

export async function getByRefCode(
  refCode: string,
): Promise<Registration | null> {
  const db = await readDb();
  return db.registrations.find((r) => r.refCode === refCode) ?? null;
}

export type CreateInput = {
  refCode: string;
  passwordHash: string;
  name: string;
  email: string;
  phone: string;
  organization?: string;
  notes?: string;
};

export async function create(input: CreateInput): Promise<Registration> {
  const db = await readDb();
  const now = new Date().toISOString();
  const reg: Registration = {
    id: nanoid(12),
    refCode: input.refCode,
    passwordHash: input.passwordHash,
    name: input.name,
    email: input.email,
    phone: input.phone,
    organization: input.organization,
    notes: input.notes,
    documents: [],
    createdAt: now,
    updatedAt: now,
  };
  db.registrations.push(reg);
  await writeDb(db);
  return reg;
}

export async function update(
  id: string,
  patch: Partial<
    Pick<Registration, "name" | "email" | "phone" | "organization" | "notes">
  >,
): Promise<Registration> {
  const db = await readDb();
  const idx = db.registrations.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error("Registration not found");
  const updated: Registration = {
    ...db.registrations[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  db.registrations[idx] = updated;
  await writeDb(db);
  return updated;
}

export async function addDocuments(
  id: string,
  docs: Document[],
): Promise<Registration> {
  const db = await readDb();
  const idx = db.registrations.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error("Registration not found");
  const reg = db.registrations[idx];
  const updated: Registration = {
    ...reg,
    documents: [...reg.documents, ...docs],
    updatedAt: new Date().toISOString(),
  };
  db.registrations[idx] = updated;
  await writeDb(db);
  return updated;
}

export async function removeDocument(
  id: string,
  docId: string,
): Promise<Registration> {
  const db = await readDb();
  const idx = db.registrations.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error("Registration not found");
  const reg = db.registrations[idx];
  const updated: Registration = {
    ...reg,
    documents: reg.documents.filter((d) => d.id !== docId),
    updatedAt: new Date().toISOString(),
  };
  db.registrations[idx] = updated;
  await writeDb(db);
  return updated;
}
