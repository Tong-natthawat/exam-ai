import { Redis } from "@upstash/redis";
import { nanoid } from "nanoid";
import type { Document, Registration } from "@/types/registration";

const REGS_KEY = "regs";
const REFCODES_KEY = "refcodes";

let _redis: Redis | null = null;
function redis(): Redis {
  if (_redis) return _redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set",
    );
  }
  _redis = new Redis({ url, token });
  return _redis;
}

function parseReg(value: unknown): Registration | null {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Registration;
    } catch {
      return null;
    }
  }
  if (typeof value === "object") return value as Registration;
  return null;
}

export async function listAll(): Promise<Registration[]> {
  const raw = (await redis().hvals(REGS_KEY)) as unknown[] | null;
  if (!raw) return [];
  const items = raw
    .map(parseReg)
    .filter((r): r is Registration => r !== null);
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getById(id: string): Promise<Registration | null> {
  const value = await redis().hget(REGS_KEY, id);
  return parseReg(value);
}

export async function getByRefCode(
  refCode: string,
): Promise<Registration | null> {
  const id = (await redis().hget(REFCODES_KEY, refCode)) as string | null;
  if (!id) return null;
  return getById(id);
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
  const client = redis();
  await client.hset(REGS_KEY, { [reg.id]: JSON.stringify(reg) });
  await client.hset(REFCODES_KEY, { [reg.refCode]: reg.id });
  return reg;
}

export async function update(
  id: string,
  patch: Partial<
    Pick<Registration, "name" | "email" | "phone" | "organization" | "notes">
  >,
): Promise<Registration> {
  const reg = await getById(id);
  if (!reg) throw new Error("Registration not found");
  const updated: Registration = {
    ...reg,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await redis().hset(REGS_KEY, { [id]: JSON.stringify(updated) });
  return updated;
}

export async function addDocuments(
  id: string,
  docs: Document[],
): Promise<Registration> {
  const reg = await getById(id);
  if (!reg) throw new Error("Registration not found");
  const updated: Registration = {
    ...reg,
    documents: [...reg.documents, ...docs],
    updatedAt: new Date().toISOString(),
  };
  await redis().hset(REGS_KEY, { [id]: JSON.stringify(updated) });
  return updated;
}

export async function removeDocument(
  id: string,
  docId: string,
): Promise<Registration> {
  const reg = await getById(id);
  if (!reg) throw new Error("Registration not found");
  const updated: Registration = {
    ...reg,
    documents: reg.documents.filter((d) => d.id !== docId),
    updatedAt: new Date().toISOString(),
  };
  await redis().hset(REGS_KEY, { [id]: JSON.stringify(updated) });
  return updated;
}
