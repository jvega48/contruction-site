#!/usr/bin/env node
// Read-only check of the production domain: Google Workspace email records
// must stay intact, and the website must answer on the apex with HTTPS, with
// www redirecting to it. Changes nothing — only DNS lookups and GET requests.
// DNS is read from public DNS over HTTPS and web requests go to the addresses
// public DNS returns, so a stale local cache cannot change the result.
//
// Usage:
//   npm run check:domain
//   DOMAIN=jlrrconstruction.com CONTACT_EMAIL=info@jlrrconstruction.com npm run check:domain
import { lookup as systemLookup } from "node:dns/promises";
import httpLib from "node:http";
import https from "node:https";

const domain = process.env.DOMAIN || "jlrrconstruction.com";
const contactEmail = process.env.CONTACT_EMAIL || `info@${domain}`;
const apex = `https://${domain}`;

let failures = 0;
const pass = (msg) => console.log(`  PASS  ${msg}`);
const fail = (msg) => { failures++; console.log(`  FAIL  ${msg}`); };
const info = (msg) => console.log(`  INFO  ${msg}`);

// Public DNS over HTTPS (Google). Plain DNS on port 53 can be answered by a
// router, ISP or filtering service with a stale cached copy, even when the
// query is addressed to 8.8.8.8, so the checker asks over HTTPS instead.
async function doh(name, type) {
  try {
    const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, {
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json();
    return body.Answer ?? [];
  } catch {
    return [];
  }
}
const unquote = (data) => data.replace(/^"|"$/g, "").replace(/"\s*"/g, "");
const records = async (name, type, code) =>
  (await doh(name, type)).filter((r) => r.type === code).map((r) => r.data);

// IPv4 addresses a name resolves to in public DNS (following a CNAME).
const publicIps = new Map();
async function publicA(name) {
  if (!publicIps.has(name)) publicIps.set(name, await records(name, "A", 1));
  return publicIps.get(name);
}

// GET without following redirects, connecting to the address public DNS
// gives for the host rather than whatever this machine's resolver returns.
async function get(url) {
  const { hostname, protocol } = new URL(url);
  const ips = await publicA(hostname);
  const lib = protocol === "https:" ? https : httpLib;
  return new Promise((resolve) => {
    const req = lib.get(
      url,
      {
        timeout: 15000,
        lookup: ips.length
          ? (_host, opts, cb) => (opts?.all ? cb(null, [{ address: ips[0], family: 4 }]) : cb(null, ips[0], 4))
          : undefined,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            headers: { get: (h) => res.headers[h.toLowerCase()] ?? null },
            text: async () => Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", (error) => resolve({ error }));
  });
}

console.log(`\nGoogle Workspace email records for ${domain} (must remain intact)`);

const mx = (await records(domain, "MX", 15)).map((d) => {
  const [priority, exchange] = d.split(/\s+/);
  return { priority: Number(priority), exchange: exchange.replace(/\.$/, "") };
});
const googleMx = mx.filter((r) => /(^|\.)google\.com$|googlemail\.com$/i.test(r.exchange));
if (googleMx.length) pass(`MX → ${googleMx.map((r) => `${r.priority} ${r.exchange}`).join(", ")}`);
else fail(`MX does not point to Google (found: ${mx.map((r) => r.exchange).join(", ") || "none"})`);
const otherMx = mx.filter((r) => !googleMx.includes(r));
if (otherMx.length) fail(`unexpected non-Google MX on the root: ${otherMx.map((r) => r.exchange).join(", ")}`);

const rootTxt = (await records(domain, "TXT", 16)).map(unquote);
const spf = rootTxt.filter((t) => t.toLowerCase().startsWith("v=spf1"));
if (spf.length === 1 && spf[0].includes("include:_spf.google.com")) pass(`SPF (single record) → ${spf[0]}`);
else if (spf.length > 1) fail(`${spf.length} SPF records on the root — receivers treat that as a permanent error: ${spf.join(" | ")}`);
else fail(`SPF missing or without include:_spf.google.com (found: ${spf.join(" | ") || "none"})`);

const dkim = (await records(`google._domainkey.${domain}`, "TXT", 16)).map(unquote);
if (dkim.some((t) => t.startsWith("v=DKIM1"))) pass("Google DKIM (google._domainkey) present");
else fail("Google DKIM record google._domainkey not found");

const dmarc = (await records(`_dmarc.${domain}`, "TXT", 16)).map(unquote);
if (dmarc.length) pass(`DMARC → ${dmarc.join(" | ")}`);
else info("no DMARC record (_dmarc) — optional; see docs/CUSTOM-DOMAIN.md");

for (const t of rootTxt.filter((t) => t.startsWith("google-site-verification"))) pass(`Google verification TXT present (${t.slice(0, 40)}…)`);

console.log(`\nWebsite`);

const a = await publicA(domain);
info(`${domain} A (public DNS) → ${a.join(", ") || "none"}`);
const wwwCname = (await records(`www.${domain}`, "CNAME", 5)).map((d) => d.replace(/\.$/, ""));
info(`www.${domain} (public DNS) → ${wwwCname.length ? `CNAME ${wwwCname.join(", ")}` : `A ${(await publicA(`www.${domain}`)).join(", ") || "none"}`}`);
try {
  const local = (await systemLookup(domain, { all: true, family: 4 })).map((r) => r.address);
  const same = local.length === a.length && local.every((ip) => a.includes(ip));
  if (same) info(`this machine's resolver agrees with public DNS`);
  else info(`this machine's resolver still returns ${local.join(", ")} — a stale local, router or ISP cache; it clears when the old TTL runs out`);
} catch {
  info("this machine's resolver did not answer for the domain");
}

const home = await get(`${apex}/`);
if (home.error) fail(`${apex}/ unreachable over HTTPS: ${home.error.message}`);
else {
  const server = home.headers.get("server") || "unknown";
  if (home.status === 200) pass(`${apex}/ → 200 over HTTPS (server: ${server})`);
  else fail(`${apex}/ → ${home.status} (server: ${server})`);
  if (server.toLowerCase() !== "vercel") info(`site is not served by Vercel yet (server: ${server})`);

  if (home.status === 200) {
    const html = await home.text();
    const canonical = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i)?.[1];
    if (canonical === apex || canonical === `${apex}/`) pass(`canonical → ${canonical}`);
    else fail(`homepage canonical is ${canonical ? `"${canonical}"` : "missing"} (expected ${apex})`);
  }
}

const www = await get(`https://www.${domain}/`);
if (www.error) fail(`https://www.${domain}/ unreachable: ${www.error.message}`);
else {
  const loc = www.headers.get("location") || "";
  if ([301, 308].includes(www.status) && loc.replace(/\/$/, "") === apex) pass(`www → ${www.status} ${loc}`);
  else fail(`www should permanently redirect to ${apex} (got ${www.status}${loc ? ` → ${loc}` : ""})`);
}

const http = await get(`http://${domain}/`);
if (http.error) fail(`http://${domain}/ unreachable: ${http.error.message}`);
else {
  const loc = http.headers.get("location") || "";
  if ([301, 302, 307, 308].includes(http.status) && loc.startsWith("https://")) pass(`http → ${http.status} ${loc}`);
  else fail(`http should redirect to https (got ${http.status}${loc ? ` → ${loc}` : ""})`);
}

const robots = await get(`${apex}/robots.txt`);
if (!robots.error && robots.status === 200 && (await robots.text()).includes(`Sitemap: ${apex}/sitemap.xml`)) pass("robots.txt points at the apex sitemap");
else fail(`robots.txt missing or not pointing at ${apex}/sitemap.xml`);

const contact = await get(`${apex}/contact`);
if (!contact.error && contact.status === 200 && (await contact.text()).includes(contactEmail)) pass(`/contact shows ${contactEmail}`);
else fail(`/contact does not show ${contactEmail}`);

const api = await get(`${apex}/api/v1/openapi.json`);
// Require JSON: some hosts (Squarespace) answer 200 with an HTML page for any path.
const apiType = api.error ? "" : api.headers.get("content-type") || "";
if (!api.error && api.status === 200 && apiType.includes("application/json")) pass("/api/v1/openapi.json → 200 JSON");
else fail(`/api/v1/openapi.json → ${api.error ? api.error.message : `${api.status} ${apiType}`}`);

console.log(failures ? `\n✖ ${failures} check(s) failed\n` : "\n✔ all checks passed\n");
process.exit(failures ? 1 : 0);
