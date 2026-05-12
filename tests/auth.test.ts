import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
  signAdminJwt,
  verifyAdminJwt,
  verifyAdminCredentials,
} from "@/lib/auth";

describe("lib/auth", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("hunter2");
    expect(hash).not.toBe("hunter2");
    expect(await verifyPassword("hunter2", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("signs and verifies an admin JWT round-trip", async () => {
    const token = await signAdminJwt();
    expect(typeof token).toBe("string");
    expect(await verifyAdminJwt(token)).toBe(true);
    expect(await verifyAdminJwt("not.a.token")).toBe(false);
  });

  it("verifies admin credentials from env", () => {
    expect(verifyAdminCredentials("admin", "admin123")).toBe(true);
    expect(verifyAdminCredentials("admin", "wrong")).toBe(false);
    expect(verifyAdminCredentials("nope", "admin123")).toBe(false);
  });
});
