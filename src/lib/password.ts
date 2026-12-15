import { hash, verify } from "@node-rs/argon2";

// Argon2id with OWASP-recommended parameters (19 MiB memory, 2 iterations, 1 lane).
const ARGON = { memoryCost: 19456, timeCost: 2, parallelism: 1, algorithm: 2 as const };

export const hashPassword = (password: string) => hash(password, ARGON);
export async function verifyPassword(hashed: string, password: string) {
  try { return await verify(hashed, password); } catch { return false; }
}
