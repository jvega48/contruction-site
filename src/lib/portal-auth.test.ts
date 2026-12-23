// Who counts as a customer, and what the customer sign-in does with everyone else.
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
  portals: [] as string[],
  signOut: vi.fn(async () => ({})),
  users: [] as { id: string; authId: string | null; email: string; role: string; isActive: boolean }[],
}));

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw Object.assign(new Error("REDIRECT"), { to });
  },
}));
vi.mock("@/lib/auth-config", () => ({ isAuthConfigured: () => true, devAdminEmail: () => null }));
vi.mock("@/lib/mfa", () => ({ requireAal2: async () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async (portal = "staff") => {
    state.portals.push(portal);
    return {
      auth: {
        getUser: async () => ({ data: { user: state.user } }),
        signInWithPassword: async () => ({ data: { user: state.user }, error: state.user ? null : { status: 400 } }),
        signOut: state.signOut,
      },
    };
  },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: async ({ where }: { where: { authId?: string; email?: string } }) =>
        state.users.find((u) => (where.authId ? u.authId === where.authId : u.email === where.email)) ?? null,
      update: async ({ where, data }: { where: { id: string }; data: object }) => Object.assign(state.users.find((u) => u.id === where.id)!, data),
    },
    client: { upsert: async ({ where }: { where: { userId: string } }) => ({ id: `client-of-${where.userId}` }) },
  },
}));

import { findCustomerUser, getPortalSession } from "./portal-auth";
import { customerLogin } from "@/app/auth/client/actions";

const auth = (email: string, confirmed = true) => ({ id: `auth-${email}`, email, email_confirmed_at: confirmed ? "2026-12-01T00:00:00Z" : undefined });
const row = (email: string, over: object = {}) => ({ id: `db-${email}`, authId: null, email, role: "CLIENT", isActive: true, ...over });
const form = (email: string) => {
  const f = new FormData();
  f.set("email", email);
  f.set("password", "some-password-123");
  return f;
};
async function redirectOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return decodeURIComponent((e as { to?: string }).to ?? `threw: ${(e as Error).message}`);
  }
  return "no redirect";
}

beforeEach(() => {
  state.user = null;
  state.users = [];
  state.portals = [];
  state.signOut.mockClear();
});

describe("who is a customer", () => {
  it("links a customer to their sign-in once, by confirmed email", async () => {
    state.users = [row("a@example.com")];
    expect((await findCustomerUser(auth("a@example.com")))?.authId).toBe("auth-a@example.com");
    expect(await findCustomerUser({ ...auth("a@example.com"), id: "someone-else" })).toBeNull();
  });

  it("refuses unconfirmed, unknown, inactive and staff accounts", async () => {
    state.users = [row("a@example.com"), row("off@example.com", { isActive: false }), row("boss@example.com", { role: "ADMINISTRATOR", authId: "auth-boss@example.com" })];
    expect(await findCustomerUser(auth("a@example.com", false))).toBeNull();
    for (const e of ["nobody@example.com", "off@example.com", "boss@example.com"]) expect(await findCustomerUser(auth(e))).toBeNull();
  });
});

describe("customer portal session", () => {
  it("sends a signed-out visitor to the customer sign-in, never the staff one", async () => {
    expect(await redirectOf(getPortalSession())).toBe("/auth/client/login?redirectTo=/portal");
    expect(state.portals).toEqual(["customer"]);
  });

  it("refuses a staff account without mentioning the admin", async () => {
    state.users = [row("boss@example.com", { role: "ADMINISTRATOR", authId: "auth-boss@example.com" })];
    state.user = auth("boss@example.com");
    expect(await redirectOf(getPortalSession())).toBe("/auth/client/denied");
  });
});

describe("customer sign-in", () => {
  it("opens the portal, and only the portal", async () => {
    state.users = [row("a@example.com")];
    state.user = auth("a@example.com");
    expect(await redirectOf(customerLogin("/portal/invoices", form("a@example.com")))).toBe("/portal/invoices");
    expect(await redirectOf(customerLogin("/admin", form("a@example.com")))).toBe("/portal");
  });

  it("answers staff exactly like a wrong password, and ends only this attempt", async () => {
    const wrong = await redirectOf(customerLogin(undefined, form("boss@example.com")));
    state.users = [row("boss@example.com", { role: "ADMINISTRATOR", authId: "auth-boss@example.com" })];
    state.user = auth("boss@example.com");
    expect(await redirectOf(customerLogin(undefined, form("boss@example.com")))).toBe(wrong);
    expect(state.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
});
