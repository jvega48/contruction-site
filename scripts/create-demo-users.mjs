#!/usr/bin/env node
// Creates real Supabase auth accounts for every seeded demo User, so the
// demo login pages actually work (seed.ts only creates Prisma rows, not
// auth accounts — Supabase auth and the app's User table are decoupled
// via User.authId, linked by email on first login in getPortalSession /
// getAdminSession).
// Usage: npm run seed:auth
import { createClient } from "@supabase/supabase-js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env-utils.mjs";
import { prisma } from "../src/lib/prisma.ts";

const root = path.resolve(fileURLToPath(import.meta.url), "../..");
const env = loadEnv(root);

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
const password = env.DEMO_SEED_PASSWORD || "Demo1234!";

if (!supabaseUrl || !serviceRoleKey || serviceRoleKey.includes("your-service-role-key")) {
  console.error(
    "\n✖ SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_URL not set in .env.local — " +
      "cannot create demo auth accounts.\n"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const users = await prisma.user.findMany({
  where: { authId: null },
  select: { id: true, email: true, fullName: true },
});

if (users.length === 0) {
  console.log("All seeded users already have linked Supabase auth accounts.");
  await prisma.$disconnect();
  process.exit(0);
}

console.log(`Creating ${users.length} Supabase auth account(s), password: ${password}\n`);

for (const user of users) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: user.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: user.fullName },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already been registered")) {
      console.log(`  - ${user.email}: already exists in Supabase, skipping link (sign in once to auto-link).`);
    } else {
      console.error(`  ✖ ${user.email}: ${error.message}`);
    }
    continue;
  }

  await prisma.user.update({ where: { id: user.id }, data: { authId: data.user.id } });
  console.log(`  ✔ ${user.email}`);
}

console.log(`\nDemo login password for all accounts: ${password}`);
await prisma.$disconnect();
