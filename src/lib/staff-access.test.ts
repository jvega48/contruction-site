import { describe, expect, it } from "vitest";
import { checkStaffAccess, staffAccessList } from "./staff-access";

const list = staffAccessList("Person.One@Example.com=administrator, person.two@example.com=OFFICE_MANAGER, bad, x@y.z=KING");

function user(email: string, opts: { provider?: string; verified?: boolean; confirmed?: boolean; identityEmail?: string } = {}) {
  return {
    email,
    email_confirmed_at: opts.confirmed === false ? undefined : "2026-12-15T00:00:00Z",
    app_metadata: { provider: opts.provider ?? "google" },
    identities: [
      {
        provider: opts.provider ?? "google",
        identity_data: { email: opts.identityEmail ?? email, email_verified: opts.verified ?? true },
      },
    ],
  } as never;
}

describe("staff access", () => {
  it("parses the list, normalising case and ignoring bad entries", () => {
    expect([...list.entries()]).toEqual([
      ["person.one@example.com", "ADMINISTRATOR"],
      ["person.two@example.com", "OFFICE_MANAGER"],
    ]);
  });
  it("lets listed, verified Google accounts in with their role", () => {
    expect(checkStaffAccess(user("person.one@example.com"), list)).toEqual({ ok: true, email: "person.one@example.com", role: "ADMINISTRATOR" });
    expect(checkStaffAccess(user("PERSON.TWO@example.com"), list)).toMatchObject({ ok: true, role: "OFFICE_MANAGER" });
  });
  it("refuses unlisted accounts", () => {
    expect(checkStaffAccess(user("someone.else@example.com"), list)).toEqual({ ok: false, reason: "not_listed" });
  });
  it("refuses unverified, non-Google or mismatched identities", () => {
    expect(checkStaffAccess(user("person.one@example.com", { verified: false }), list).ok).toBe(false);
    expect(checkStaffAccess(user("person.one@example.com", { confirmed: false }), list).ok).toBe(false);
    expect(checkStaffAccess(user("person.one@example.com", { provider: "email" }), list).ok).toBe(false);
    expect(checkStaffAccess(user("person.one@example.com", { identityEmail: "other@example.com" }), list).ok).toBe(false);
  });
  it("refuses everyone when the list is empty", () => {
    expect(checkStaffAccess(user("person.one@example.com"), staffAccessList("")).ok).toBe(false);
  });
  it("grants nothing to an approved email whose role is still pending", () => {
    const pending = staffAccessList("staff.one@example.com=PENDING, staff.two@example.com, staff.three@example.com=");
    expect(pending.size).toBe(0);
    expect(checkStaffAccess(user("staff.one@example.com"), pending)).toEqual({ ok: false, reason: "not_listed" });
    expect(checkStaffAccess(user("staff.two@example.com"), pending)).toEqual({ ok: false, reason: "not_listed" });
  });

  it("matches a mixed-case approved email against Google's lowercase address", () => {
    const l = staffAccessList("Staff.One@Example.com=PROJECT_MANAGER");
    expect(checkStaffAccess(user("staff.one@example.com"), l)).toEqual({ ok: true, email: "staff.one@example.com", role: "PROJECT_MANAGER" });
  });
});
