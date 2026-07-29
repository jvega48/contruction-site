#!/usr/bin/env node
// One-command bootstrap: validates .env.local, applies the DB schema,
// seeds demo data, and (optionally) creates matching demo login accounts.
// Usage: npm run setup
import { existsSync, copyFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadEnv } from "./env-utils.mjs";

const root = path.resolve(fileURLToPath(import.meta.url), "../..");
const envLocalPath = path.join(root, ".env.local");
const envExamplePath = path.join(root, ".env.example");

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function step(message) {
  console.log(`\n▶ ${message}`);
}

// 1. Ensure .env.local exists
if (!existsSync(envLocalPath)) {
  copyFileSync(envExamplePath, envLocalPath);
  fail(
    "Created .env.local from .env.example — fill in at least DATABASE_URL, " +
      "NEXT_PUBLIC_SUPABASE_URL, and NEXT_PUBLIC_SUPABASE_ANON_KEY, then run `npm run setup` again.\n\n" +
      "See README.md > Environment Variables for where to get each value."
  );
}

const env = loadEnv(root);

// 2. Validate required vars are actually filled in (not just present/placeholder).
// DATABASE_URL is the only hard requirement — Supabase is optional (a
// public-only deploy with no login system is a supported configuration;
// see isAuthConfigured() in src/lib/auth-config.ts).
if (!env.DATABASE_URL || env.DATABASE_URL.includes("user:password@ep-xxx")) {
  fail(
    "DATABASE_URL in .env.local is missing or still a placeholder.\n\n" +
      "Fill in a real value (see README.md > Environment Variables), then run `npm run setup` again."
  );
}

const supabaseConfigured =
  env.NEXT_PUBLIC_SUPABASE_URL &&
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project.supabase.co");

if (!supabaseConfigured) {
  console.log(
    "\n  NEXT_PUBLIC_SUPABASE_URL/ANON_KEY not set — continuing without auth.\n" +
      "  /portal, /admin, /employee, and /auth/* will show a \"not configured\" page.\n" +
      "  Set them in .env.local and re-run `npm run setup` to enable real logins."
  );
}

const childEnv = { ...process.env, ...env };

// 3. Generate Prisma client
step("Generating Prisma client...");
execSync("npx prisma generate", { stdio: "inherit", cwd: root });

// 4. Apply schema to the database
// `db push` is used instead of `migrate deploy` because this repo ships
// schema.prisma without a committed migration history (see README > Known
// Limitations) — push is the correct tool for a schema with no migrations.
// If you've since added a prisma/migrations directory, switch this to
// `npx prisma migrate deploy`.
step("Applying database schema (prisma db push)...");
try {
  execSync("npx prisma db push", { stdio: "inherit", cwd: root, env: childEnv });
} catch {
  fail(
    "Could not connect to the database. Double-check DATABASE_URL in .env.local " +
      "(use the pooled connection string for Neon, and make sure sslmode=require is present)."
  );
}

// 5. Seed demo data, but only on a fresh database (seed.ts is not idempotent —
// re-running it against an already-seeded DB will hit unique constraint errors).
step("Checking whether the database already has data...");
let alreadySeeded = false;
try {
  const result = execSync("npx tsx scripts/check-seeded.mjs", { cwd: root, env: childEnv });
  alreadySeeded = parseInt(result.toString().trim(), 10) > 0;
} catch {
  // If the count check itself fails, fall through and attempt to seed anyway.
}

if (alreadySeeded) {
  console.log("  Database already has data — skipping seed. Run `npx prisma db seed` manually to force it.");
} else {
  step("Seeding demo data...");
  execSync("npx prisma db seed", { stdio: "inherit", cwd: root, env: childEnv });
}

// 6. Optionally create matching Supabase auth accounts for the seeded users
if (env.SUPABASE_SERVICE_ROLE_KEY && !env.SUPABASE_SERVICE_ROLE_KEY.includes("your-service-role-key")) {
  step("Creating demo Supabase auth accounts (npm run seed:auth)...");
  execSync("node scripts/create-demo-users.mjs", { stdio: "inherit", cwd: root, env: childEnv });
} else {
  console.log(
    "\n  Skipping demo auth account creation — SUPABASE_SERVICE_ROLE_KEY not set.\n" +
      "  Set it and run `npm run seed:auth` to create working demo logins,\n" +
      "  or sign up manually at /auth/signup."
  );
}

console.log("\n✔ Setup complete. Run `npm run dev` and open http://localhost:3000\n");
