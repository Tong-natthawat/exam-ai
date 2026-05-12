import { describe, expect, it } from "vitest";
import { generateRefCode } from "@/lib/refcode";

describe("lib/refcode", () => {
  it("generates an 8-character code from the unambiguous alphabet", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateRefCode();
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    }
  });

  it("produces unique codes across many invocations", () => {
    const codes = new Set<string>();
    for (let i = 0; i < 500; i++) codes.add(generateRefCode());
    expect(codes.size).toBe(500);
  });
});
