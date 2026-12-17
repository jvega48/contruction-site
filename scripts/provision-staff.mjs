#!/usr/bin/env node
// Creates or updates JLRR staff sign-in accounts in Supabase Auth.
//
//   node scripts/provision-staff.mjs [--dry-run] [--reissue] email [email ...]
//
// For each email:
// - no account yet: creates one with a random temporary password (32
//   characters from crypto.randomBytes) that is NEVER printed, stored or
//   logged, marks the email confirmed, and sets the server-only markers
//   app_metadata.jlrr_staff = true and must_change_password = true;
// - account exists: adds jlrr_staff = true (keeps everything else). With
//   --reissue it also replaces the password with a new random one and sets
//   must_change_password = true.
//
// Nobody, including whoever runs this, learns the temporary password. Each
// person gets in by proving they own the address: "Continue with Google"
// (Google-verified Gmail is linked to the account) or "Forgot password?"
// (Supabase emails a one-time link). Either way they must then choose their
// own password before the console opens (enforced on the server).
//
// The ROLE is not set here: it comes from STAFF_ACCESS on the server
// (Vercel), e.g. STAFF_ACCESS="a@example.com=ADMINISTRATOR". An account that
// is not on STAFF_ACCESS is refused even if it exists.
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
// (never commit them). Prints emails and user ids only.
//
// Extra modes:
//   --status            read-only: report what Supabase holds for each email
//                       (exists, confirmed, staff marker, must-change flag,
//                       role in the local STAFF_ACCESS). Changes nothing.
//   --setup-link=DIR    after creating/updating, write a one-time "set your
//                       password" link for each email to DIR/<email>.txt
//                       (never printed). The link opens /auth/confirm on
//                       NEXT_PUBLIC_SITE_URL (or --site=URL), signs the person
//                       in once and sends them to choose their own password.
//                       Use it when Supabase's built-in mailer can't reach the
//                       person. Deliver it privately; it expires (Supabase
//                       "Email OTP expiration", 1 hour by default) and works once.
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./env-utils.mjs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const reissue = args.includes("--reissue");
const statusOnly = args.includes("--status");
const linkDir = args.find((a) => a.startsWith("--setup-link="))?.slice("--setup-link=".length) || null;
const siteArg = args.find((a) => a.startsWith("--site="))?.slice("--site=".length) || null;
const emails = [...new Set(args.filter((a) => !a.startsWith("--")).map((e) => e.trim().toLowerCase()))];

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

if (emails.length === 0) fail("Give at least one email: node scripts/provision-staff.mjs person@example.com");
for (const e of emails) if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) fail(`Not an email address: ${e}`);

const root = path.resolve(fileURLToPath(import.meta.url), "../..");
const env = { ...loadEnv(root), ...process.env };
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || key.includes("your-service-role-key")) {
  fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local.");
}

const roles = new Map(
  String(env.STAFF_ACCESS ?? "")
    .split(/[,;\n]/)
    .map((p) => p.split("=").map((s) => s?.trim()))
    .filter(([e, r]) => e && r)
    .map(([e, r]) => [e.toLowerCase(), r.toUpperCase()]),
);
const listed = new Set(roles.keys());

const site = (siteArg || env.NEXT_PUBLIC_SITE_URL || "").replace(/\/+$/, "");
if (linkDir && !/^https?:\/\/[^/]+$/.test(site)) fail("--setup-link needs NEXT_PUBLIC_SITE_URL (or --site=https://...) without a path.");

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const temporaryPassword = () => randomBytes(24).toString("base64url"); // 32 characters, 192 bits

async function findUser(email) {
  for (let page = 1; page < 100; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail(`Could not list users: ${error.message}`);
    const hit = data.users.find((u) => (u.email ?? "").toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

/** Writes a one-time password-setup link to a private file. The link itself is never printed. */
async function writeSetupLink(email) {
  const { data, error } = await supabase.auth.admin.generateLink({ type: "recovery", email });
  if (error || !data?.properties?.hashed_token) fail(`Could not create a setup link for ${email}: ${error?.message ?? "no token"}`);
  const link = `${site}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery&next=${encodeURIComponent("/auth/update-password")}`;
  mkdirSync(linkDir, { recursive: true });
  const file = path.join(linkDir, `${email}.txt`);
  writeFileSync(
    file,
    [
      `JLRR Construction staff console: set your password`,
      ``,
      `Account: ${email}`,
      `Created: ${new Date().toISOString()}`,
      ``,
      `Open this link once, soon (it expires, usually after 1 hour), and choose your own password:`,
      link,
      ``,
      `Then sign in at ${site}/auth/login with your email and the password you chose.`,
      `Do not forward this link. Delete this file after it has been used.`,
      ``,
    ].join("\n"),
    { mode: 0o600 },
  );
  console.log(`setup link    ${email}  written to ${file}  (not shown)`);
}

console.log(`Supabase project: ${new URL(url).host}${dryRun ? "  (dry run: nothing is changed)" : ""}${statusOnly ? "  (status: read-only)" : ""}`);

if (statusOnly) {
  for (const email of emails) {
    const listedUser = await findUser(email);
    // listUsers leaves out identities; read the full record.
    const u = listedUser ? ((await supabase.auth.admin.getUserById(listedUser.id)).data?.user ?? listedUser) : null;
    if (!u) {
      console.log(`${email}\n  account: NOT FOUND in Supabase Auth\n  STAFF_ACCESS (local): ${roles.get(email) ?? "not listed"}`);
      continue;
    }
    const meta = u.app_metadata ?? {};
    const providers = (u.identities ?? []).map((i) => i.provider).join(", ") || "none";
    console.log(
      [
        `${email}`,
        `  account: exists  id=${u.id}`,
        `  email confirmed: ${u.email_confirmed_at ? "yes" : "NO"}`,
        `  sign-in methods: ${providers}`,
        `  staff marker (jlrr_staff): ${meta.jlrr_staff === true ? "yes" : "NO"}`,
        `  must change password at next sign-in: ${meta.must_change_password === true ? "yes" : "no"}`,
        `  last sign-in: ${u.last_sign_in_at ?? "never"}`,
        `  STAFF_ACCESS (local): ${roles.get(email) ?? "not listed"}`,
      ].join("\n"),
    );
  }
  process.exit(0);
}

for (const email of emails) {
  const existing = await findUser(email);
  const note = listed.size && !listed.has(email) ? "  [not on the local STAFF_ACCESS: will be refused until listed on the server]" : "";
  if (!existing) {
    if (dryRun) {
      console.log(`would create  ${email}${note}`);
      continue;
    }
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: temporaryPassword(),
      email_confirm: true,
      app_metadata: { jlrr_staff: true, must_change_password: true },
    });
    if (error) fail(`Could not create ${email}: ${error.message}`);
    console.log(`created       ${email}  id=${data.user.id}  (temporary password not shown; must be replaced at first sign-in)${note}`);
    if (linkDir) await writeSetupLink(email);
    continue;
  }
  const appMetadata = { ...existing.app_metadata, jlrr_staff: true, ...(reissue ? { must_change_password: true } : {}) };
  if (dryRun) {
    console.log(`would update  ${email}  id=${existing.id}${reissue ? "  (new temporary password)" : ""}${note}`);
    continue;
  }
  const { error } = await supabase.auth.admin.updateUserById(existing.id, {
    app_metadata: appMetadata,
    ...(reissue ? { password: temporaryPassword() } : {}),
  });
  if (error) fail(`Could not update ${email}: ${error.message}`);
  console.log(`updated       ${email}  id=${existing.id}${reissue ? "  (new temporary password, not shown)" : ""}${note}`);
  if (linkDir) await writeSetupLink(email);
}
