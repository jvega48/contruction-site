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
