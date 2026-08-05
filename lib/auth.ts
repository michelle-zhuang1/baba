import { timingSafeEqual } from "crypto";

export function isValidSecret(provided: string, expected: string): boolean {
  if (!expected) return false;

  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) return false;

  return timingSafeEqual(providedBuf, expectedBuf);
}
