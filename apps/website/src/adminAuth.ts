import { env } from "void/env";

/**
 * Sjekker `Authorization: Bearer <ADMIN_TOKEN>`. Uten en ADMIN_TOKEN på minst
 * 16 tegn er opplasting slått av.
 */
export function isAdmin(authorization: string | undefined): boolean {
  const token = env.ADMIN_TOKEN;
  if (!token || token.length < 16 || !authorization?.startsWith("Bearer ")) return false;
  return constantTimeEqual(authorization.slice("Bearer ".length), token);
}

/** Sammenligner uten å røpe gjennom svartiden hvor mange tegn som stemte. */
function constantTimeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}
