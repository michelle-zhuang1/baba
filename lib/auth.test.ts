import { describe, expect, it } from "vitest";
import { isValidSecret } from "./auth";

describe("isValidSecret", () => {
  it("returns true when the provided token matches the configured secret", () => {
    expect(isValidSecret("correct-horse-battery-staple", "correct-horse-battery-staple")).toBe(
      true,
    );
  });

  it("returns false when the provided token does not match", () => {
    expect(isValidSecret("wrong-token", "correct-horse-battery-staple")).toBe(false);
  });

  it("fails closed when no secret is configured, even if the provided token is also empty", () => {
    expect(isValidSecret("", "")).toBe(false);
  });
});
