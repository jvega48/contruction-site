import { customerPath, portalOf, staffPath } from "./site";
import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl, safeRedirectPath, siteUrl } from "./site";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("siteUrl", () => {
  it("uses NEXT_PUBLIC_SITE_URL without a trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://jlrrconstruction.com/");
    expect(siteUrl()).toBe("https://jlrrconstruction.com");
  });

  it("falls back to localhost when unset", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});

describe("absoluteUrl", () => {
  it("joins the site URL and a path", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://jlrrconstruction.com");
    expect(absoluteUrl("/auth/callback")).toBe("https://jlrrconstruction.com/auth/callback");
    expect(absoluteUrl("sitemap.xml")).toBe("https://jlrrconstruction.com/sitemap.xml");
  });
});

describe("safeRedirectPath", () => {
  it("keeps same-site paths", () => {
    expect(safeRedirectPath("/admin")).toBe("/admin");
    expect(safeRedirectPath("/auth/update-password")).toBe("/auth/update-password");
  });

  it("rejects off-site and malformed targets", () => {
    for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "@evil.example", "", null, undefined]) {
      expect(safeRedirectPath(bad)).toBe("/portal");
    }
  });

  it("uses the given fallback", () => {
    expect(safeRedirectPath("https://evil.example", "/")).toBe("/");
  });
});

describe("keeping the two portals apart", () => {
  it("knows which sign-in a page belongs to", () => {
    for (const p of ["/portal", "/portal/invoices/1", "/portal?x=1", "/auth/client/login"]) expect(portalOf(p)).toBe("customer");
    for (const p of ["/admin", "/portfolio", "/portals", "/auth/login", "/auth/clients", "/employee", "/"]) expect(portalOf(p)).toBe("staff");
  });

  it("only ever sends customers to customer pages", () => {
    expect(customerPath("/portal/invoices/1?paid=true")).toBe("/portal/invoices/1?paid=true");
    for (const bad of [null, undefined, "", "/admin", "/portal/../admin", "/portal/%2e%2e/admin", "/portfolio", "//evil.example/portal", "/\t/evil.example/portal", "https://evil.example/portal", "\\\\evil.example"]) {
      expect(customerPath(bad)).toBe("/portal");
    }
  });

  it("never sends staff to customer pages", () => {
    expect(staffPath("/admin/invoices")).toBe("/admin/invoices");
    for (const p of [undefined, "/portal", "/portal/invoices", "/auth/client/login", "https://evil.example"]) expect(staffPath(p)).toBe("/admin");
  });
});
