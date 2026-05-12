import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "db.json");
let backup: string | null = null;

beforeEach(async () => {
  try {
    backup = await fs.readFile(DB_PATH, "utf8");
  } catch {
    backup = null;
  }
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify({ registrations: [] }), "utf8");
});

afterEach(async () => {
  if (backup !== null) {
    await fs.writeFile(DB_PATH, backup, "utf8");
  }
});

describe("lib/db", () => {
  it("creates and retrieves a registration by id and refCode", async () => {
    const db = await import("@/lib/db");
    const reg = await db.create({
      refCode: "TESTCODE",
      passwordHash: "hash",
      name: "Alice",
      email: "a@example.com",
      phone: "0800000000",
    });
    expect(reg.id).toBeDefined();
    expect(reg.refCode).toBe("TESTCODE");

    const byId = await db.getById(reg.id);
    expect(byId?.name).toBe("Alice");

    const byCode = await db.getByRefCode("TESTCODE");
    expect(byCode?.email).toBe("a@example.com");
  });

  it("updates a registration", async () => {
    const db = await import("@/lib/db");
    const reg = await db.create({
      refCode: "ABCD1234",
      passwordHash: "h",
      name: "Bob",
      email: "b@x.com",
      phone: "1",
    });
    const updated = await db.update(reg.id, { phone: "999" });
    expect(updated.phone).toBe("999");
    expect(updated.updatedAt).not.toBe(reg.updatedAt);
  });

  it("adds and removes documents", async () => {
    const db = await import("@/lib/db");
    const reg = await db.create({
      refCode: "DOCS1234",
      passwordHash: "h",
      name: "Carol",
      email: "c@x.com",
      phone: "1",
    });
    const withDocs = await db.addDocuments(reg.id, [
      {
        id: "doc1",
        filename: "a.pdf",
        storedName: "xxx-a.pdf",
        mimetype: "application/pdf",
        size: 100,
        uploadedAt: new Date().toISOString(),
      },
    ]);
    expect(withDocs.documents).toHaveLength(1);

    const removed = await db.removeDocument(reg.id, "doc1");
    expect(removed.documents).toHaveLength(0);
  });
});
