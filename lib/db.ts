import { promises as fs } from "fs";
import path from "path";
import { nanoid } from "nanoid";
import type { DbShape, Document, Registration } from "@/types/registration";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

async function readDb(): Promise<DbShape> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return JSON.parse(raw) as DbShape;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      const empty: DbShape = { registrations: [] };
      await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
      await fs.writeFile(DB_PATH, JSON.stringify(empty, null, 2), "utf8");
      return empty;
    }
    throw err;
  }
}

async function writeDb(db: DbShape): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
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
    Pick<
      Registration,
      "name" | "email" | "phone" | "organization" | "notes"
    >
  >,
): Promise<Registration> {
  const db = await readDb();
  const idx = db.registrations.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error("Registration not found");
  const reg = db.registrations[idx];
  const updated: Registration = {
    ...reg,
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

export const __testing = { readDb, writeDb, DB_PATH };
