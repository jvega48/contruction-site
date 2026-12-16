#!/usr/bin/env node
// One-command bootstrap for a LOCAL or throwaway database: validates
// .env.local and applies the committed migrations. Demo data and demo logins
// only with --with-demo-data. Never run it against production.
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

// 4. Apply the committed migrations (prisma/migrations). `db push` is NOT
// used any more: it bypasses the migration history and can alter or drop
// columns to match the schema. A database created earlier with `db push`
// must be baselined first; see docs/PRODUCTION-READINESS.md. Never point
// this script at production.
const withDemo = process.argv.includes("--with-demo-data");
step("Applying database migrations (prisma migrate deploy)...");
try {
  execSync("npx prisma migrate deploy", { stdio: "inherit", cwd: root, env: childEnv });
} catch {
  fail(
    "Migrations could not be applied. Check DATABASE_URL in .env.local. If this database was created\n" +
      "with `prisma db push` before migrations existed, follow docs/PRODUCTION-READINESS.md instead."
  );
}

// 5. Demo data and demo logins only when explicitly asked for, on a fresh,
// non-production database: `npm run setup -- --with-demo-data`.
if (!withDemo) {
  console.log("\n  No demo data loaded (pass --with-demo-data on a throwaway database to load it).");
} else {
  step("Checking whether the database already has data...");
  let alreadySeeded = false;
  try {
    const result = execSync("npx tsx scripts/check-seeded.mjs", { cwd: root, env: childEnv });
    alreadySeeded = parseInt(result.toString().trim(), 10) > 0;
  } catch {
    fail("Could not check the database for existing data; not seeding.");
  }
  if (alreadySeeded) {
    console.log("  Database already has data — skipping demo seed.");
  } else {
    step("Seeding demo data...");
    execSync("npx prisma db seed", { stdio: "inherit", cwd: root, env: childEnv });
    if (env.SUPABASE_SERVICE_ROLE_KEY && !env.SUPABASE_SERVICE_ROLE_KEY.includes("your-service-role-key")) {
      step("Creating demo Supabase auth accounts (npm run seed:auth)...");
      execSync("node scripts/create-demo-users.mjs", { stdio: "inherit", cwd: root, env: childEnv });
    }
  }
}

console.log("\n✔ Setup complete. Run `npm run dev` and open http://localhost:3000\n");
