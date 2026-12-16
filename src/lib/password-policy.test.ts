import { describe, expect, it } from "vitest";
import { passwordProblem } from "./password-policy";

describe("password policy", () => {
  const good = "correct-horse-battery-7";
  it("accepts a long, matching password", () => {
    expect(passwordProblem(good, good, "admin.one@example.com")).toBeNull();
  });
  it("rejects short, mismatched, oversized and trivial passwords", () => {
    expect(passwordProblem("short-pass1", "short-pass1")).toMatch(/at least 12/);
    expect(passwordProblem(good, good + "x")).toMatch(/do not match/);
    expect(passwordProblem("é".repeat(40), "é".repeat(40))).toMatch(/too long/);
    expect(passwordProblem("aaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaa")).toMatch(/less predictable/);
  });
  it("rejects a password containing the email name", () => {
    expect(passwordProblem("my-admin.one-pass", "my-admin.one-pass", "admin.one@example.com")).toMatch(/email/);
  });
});
