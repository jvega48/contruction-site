import type { NextConfig } from "next";

// Baseline security headers for every response. Framing is limited to our own
// origin (the invoice page prints through a same-origin hidden iframe), which
// stops other sites from embedding the admin console (clickjacking).
const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(), microphone=(), payment=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    // The Careers page was removed. Temporary (307), so browsers don't remember it if the page ever returns.
    return [{ source: "/careers", destination: "/", permanent: false }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
