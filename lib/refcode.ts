import { customAlphabet } from "nanoid";
import { getByRefCode } from "@/lib/db";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const generate = customAlphabet(ALPHABET, 8);

export function generateRefCode(): string {
  return generate();
}

export async function generateUniqueRefCode(maxTries = 10): Promise<string> {
  for (let i = 0; i < maxTries; i++) {
    const code = generate();
    const existing = await getByRefCode(code);
    if (!existing) return code;
  }
  throw new Error("Could not generate a unique ref code");
}
