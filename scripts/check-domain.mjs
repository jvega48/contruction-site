#!/usr/bin/env node
// Read-only check of the production domain: Google Workspace email records
// must stay intact, and the website must answer on the apex with HTTPS, with
// www redirecting to it. Changes nothing — only DNS lookups and GET requests.
//
// Usage:
//   npm run check:domain
//   DOMAIN=jlrrconstruction.com CONTACT_EMAIL=info@jlrrconstruction.com npm run check:domain
import { Resolver } from "node:dns/promises";

const domain = process.env.DOMAIN || "jlrrconstruction.com";
const contactEmail = process.env.CONTACT_EMAIL || `info@${domain}`;
const apex = `https://${domain}`;

const resolver = new Resolver();
resolver.setServers(["8.8.8.8", "1.1.1.1"]);

let failures = 0;
const pass = (msg) => console.log(`  PASS  ${msg}`);
const fail = (msg) => { failures++; console.log(`  FAIL  ${msg}`); };
const info = (msg) => console.log(`  INFO  ${msg}`);

async function lookup(fn, name) {
  try {
    return await fn.call(resolver, name);
  } catch {
    return [];
  }
}

async function get(url) {
  try {
    return await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  } catch (error) {
    return { error };
  }
}

const txt = (records) => records.map((chunks) => chunks.join(""));

console.log(`\nGoogle Workspace email records for ${domain} (must remain intact)`);

const mx = await lookup(resolver.resolveMx, domain);
const googleMx = mx.filter((r) => /(^|\.)google\.com$|googlemail\.com$/i.test(r.exchange));
if (googleMx.length) pass(`MX → ${googleMx.map((r) => `${r.priority} ${r.exchange}`).join(", ")}`);
else fail(`MX does not point to Google (found: ${mx.map((r) => r.exchange).join(", ") || "none"})`);
const otherMx = mx.filter((r) => !googleMx.includes(r));
if (otherMx.length) fail(`unexpected non-Google MX on the root: ${otherMx.map((r) => r.exchange).join(", ")}`);

const rootTxt = txt(await lookup(resolver.resolveTxt, domain));
const spf = rootTxt.filter((t) => t.toLowerCase().startsWith("v=spf1"));
if (spf.length === 1 && spf[0].includes("include:_spf.google.com")) pass(`SPF (single record) → ${spf[0]}`);
else if (spf.length > 1) fail(`${spf.length} SPF records on the root — receivers treat that as a permanent error: ${spf.join(" | ")}`);
else fail(`SPF missing or without include:_spf.google.com (found: ${spf.join(" | ") || "none"})`);

const dkim = txt(await lookup(resolver.resolveTxt, `google._domainkey.${domain}`));
if (dkim.some((t) => t.startsWith("v=DKIM1"))) pass("Google DKIM (google._domainkey) present");
else fail("Google DKIM record google._domainkey not found");

const dmarc = txt(await lookup(resolver.resolveTxt, `_dmarc.${domain}`));
if (dmarc.length) pass(`DMARC → ${dmarc.join(" | ")}`);
else info("no DMARC record (_dmarc) — optional; see docs/CUSTOM-DOMAIN.md");

for (const t of rootTxt.filter((t) => t.startsWith("google-site-verification"))) pass(`Google verification TXT present (${t.slice(0, 40)}…)`);

console.log(`\nWebsite`);

const a = await lookup(resolver.resolve4, domain);
info(`${domain} A → ${a.join(", ") || "none"}`);
const wwwCname = await lookup(resolver.resolveCname, `www.${domain}`);
const wwwA = wwwCname.length ? [] : await lookup(resolver.resolve4, `www.${domain}`);
info(`www.${domain} → ${wwwCname.length ? `CNAME ${wwwCname.join(", ")}` : `A ${wwwA.join(", ") || "none"}`}`);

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
