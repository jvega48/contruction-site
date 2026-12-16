// Server-side sign-in rules, exercised through the real functions with
// Supabase, the database and Next's redirect replaced by test doubles.
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
  signIn: { data: { user: null as Record<string, unknown> | null }, error: null as null | { status?: number } },
  updateUserError: null as null | { code?: string },
  adminUpdate: vi.fn(async () => ({ error: null as null | Error })),
  signOut: vi.fn(async () => ({})),
  updateUser: vi.fn(),
  dbUsers: [] as Record<string, unknown>[],
}));

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw Object.assign(new Error("REDIRECT"), { to });
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("@/lib/auth-config", () => ({ isAuthConfigured: () => true, devAdminEmail: () => null }));
vi.mock("@/lib/mfa", () => ({ requireAal2: async () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: state.user } }),
      signInWithPassword: async () => state.signIn,
      signOut: state.signOut,
      updateUser: state.updateUser,
    },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: { auth: { admin: { updateUserById: state.adminUpdate } } },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: async ({ where }: { where: { authId?: string } }) => state.dbUsers.find((u) => u.authId === where.authId) ?? null,
      findFirst: async () => null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = { id: `db-${state.dbUsers.length + 1}`, isActive: true, ...data };
        state.dbUsers.push(row);
        return row;
      },
      update: async ({ data }: { data: Record<string, unknown> }) => ({ ...state.dbUsers[0], ...data }),
    },
  },
}));

import { getAdminSession } from "./admin-auth";
import { requireApiSession } from "./api-auth";
import { loginWithPassword, updateOwnPassword } from "@/app/auth/actions";
import { can } from "./invoicing/permissions";

const ADMIN_A = "admin.one@example.com";

function account(email: string, appMetadata: Record<string, unknown> = {}) {
  return {
    id: `auth-${email}`,
    email,
    email_confirmed_at: "2026-12-15T00:00:00Z",
    app_metadata: { provider: "email", jlrr_staff: true, ...appMetadata },
    user_metadata: {},
    identities: [{ provider: "email", identity_data: { email } }],
  };
}

async function redirectOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return (e as { to?: string }).to ?? `threw: ${(e as Error).message}`;
  }
  return "no redirect";
}

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

beforeEach(() => {
  process.env.STAFF_ACCESS = `${ADMIN_A}=ADMINISTRATOR, pm.one@example.com=PROJECT_MANAGER`;
  state.user = null;
  state.signIn = { data: { user: null }, error: null };
  state.updateUserError = null;
  state.dbUsers = [];
  state.adminUpdate.mockClear();
  state.signOut.mockClear();
  state.updateUser.mockReset();
  state.updateUser.mockImplementation(async () => ({ error: state.updateUserError }));
});

describe("staff console session", () => {
  it("gives a listed, provisioned administrator the ADMINISTRATOR role and every permission", async () => {
    state.user = account(ADMIN_A);
    const { dbUser } = await getAdminSession();
    expect(dbUser.role).toBe("ADMINISTRATOR");
    for (const a of ["invoices.edit", "payments.record", "invoices.void", "customers.edit", "catalog.edit", "settings.edit", "projects.publish"] as const) {
      expect(can(dbUser.role as string, a)).toBe(true);
    }
  });

  it("keeps a project manager restricted", async () => {
    state.user = account("pm.one@example.com");
    const { dbUser } = await getAdminSession();
    expect(dbUser.role).toBe("PROJECT_MANAGER");
    expect(can(dbUser.role as string, "invoices.edit")).toBe(false);
    expect(can(dbUser.role as string, "settings.edit")).toBe(false);
    expect(can(dbUser.role as string, "payments.record")).toBe(false);
  });

  it("sends a signed-out visitor to sign in", async () => {
    expect(await redirectOf(getAdminSession())).toBe("/auth/login?redirectTo=/admin");
  });

  it("locks the console until a temporary password is replaced", async () => {
    state.user = account(ADMIN_A, { must_change_password: true });
    expect(await redirectOf(getAdminSession())).toBe("/auth/update-password?first=1");
    expect(await requireApiSession()).toBeNull();
  });

  it("ignores a role or flag the user put in their own user_metadata", async () => {
    state.user = { ...account("someone@example.com", { jlrr_staff: false }), user_metadata: { role: "ADMINISTRATOR", jlrr_staff: true } };
    expect(await redirectOf(getAdminSession())).toBe("/auth/denied");
  });
});

describe("password sign-in", () => {
  it("rejects wrong credentials without saying which part was wrong", async () => {
    state.signIn = { data: { user: null }, error: { status: 400 } };
    const to = await redirectOf(loginWithPassword(undefined, form({ email: ADMIN_A, password: "wrong-password-123" })));
    expect(decodeURIComponent(to)).toContain("That email and password do not match an approved staff account.");
  });

  it("signs out a valid account that is not approved staff", async () => {
    state.signIn = { data: { user: account("outsider@example.com") }, error: null };
    const to = await redirectOf(loginWithPassword(undefined, form({ email: "outsider@example.com", password: "whatever-password-1" })));
    expect(state.signOut).toHaveBeenCalled();
    expect(decodeURIComponent(to)).toContain("not authorized");
  });

  it("sends an administrator with a temporary password to the password screen", async () => {
    state.signIn = { data: { user: account(ADMIN_A, { must_change_password: true }) }, error: null };
    expect(await redirectOf(loginWithPassword("/admin/invoices", form({ email: ADMIN_A, password: "temp-password-xyz" })))).toBe("/auth/update-password?first=1");
  });

  it("opens the console for an administrator, and never redirects off-site", async () => {
    state.signIn = { data: { user: account(ADMIN_A) }, error: null };
    expect(await redirectOf(loginWithPassword("/admin/invoices", form({ email: ADMIN_A, password: "my-own-password-1" })))).toBe("/admin/invoices");
    expect(await redirectOf(loginWithPassword("https://evil.example/x", form({ email: ADMIN_A, password: "my-own-password-1" })))).toBe("/admin");
  });
});

describe("choosing a permanent password", () => {
  const good = "a-long-new-passphrase-42";

  it("clears the first-login flag only after Supabase accepted the new password", async () => {
    state.user = account(ADMIN_A, { must_change_password: true });
    expect(await redirectOf(updateOwnPassword(form({ password: good, confirm: good })))).toBe("/admin");
    expect(state.updateUser).toHaveBeenCalledWith({ password: good });
    expect(state.adminUpdate).toHaveBeenCalledWith(`auth-${ADMIN_A}`, {
      app_metadata: expect.objectContaining({ must_change_password: false, jlrr_staff: true }),
    });
  });

  it("keeps the flag when the new password is rejected (server-side validation)", async () => {
    state.user = account(ADMIN_A, { must_change_password: true });
    const to = await redirectOf(updateOwnPassword(form({ password: "short", confirm: "short" })));
    expect(to).toContain("/auth/update-password?first=1&error=");
    expect(state.updateUser).not.toHaveBeenCalled();
    expect(state.adminUpdate).not.toHaveBeenCalled();
  });

  it("keeps the flag when Supabase refuses the change", async () => {
    state.user = account(ADMIN_A, { must_change_password: true });
    state.updateUserError = { code: "same_password" };
    const to = await redirectOf(updateOwnPassword(form({ password: good, confirm: good })));
    expect(decodeURIComponent(to)).toContain("different from the current one");
    expect(state.adminUpdate).not.toHaveBeenCalled();
  });

  it("requires a signed-in session", async () => {
    expect(await redirectOf(updateOwnPassword(form({ password: good, confirm: good })))).toContain("/auth/login?error=");
    expect(state.updateUser).not.toHaveBeenCalled();
  });
});
