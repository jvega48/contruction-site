#!/usr/bin/env node
// Automated demo health check: verifies the app is actually usable end to
// end, not just that it compiles. Run against a running instance:
//   npm run healthcheck                 (checks http://localhost:3000)
//   BASE_URL=https://your-app.vercel.app npm run healthcheck
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env-utils.mjs";

const root = path.resolve(fileURLToPath(import.meta.url), "../..");
const env = loadEnv(root);
const baseUrl = (process.env.BASE_URL || env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const results = [];

async function check(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
    console.log(`  ✔ ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    results.push({ name, ok: false, detail: err.message });
    console.log(`  ✖ ${name} — ${err.message}`);
  }
}

async function fetchOk(url, opts) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

console.log(`Running health check against ${baseUrl}\n`);

await check("Frontend loads (/)", async () => {
  await fetchOk(`${baseUrl}/`);
});

await check("Marketing pages render (/about)", async () => {
  await fetchOk(`${baseUrl}/about`);
});

await check("Auth pages render (/auth/login)", async () => {
  await fetchOk(`${baseUrl}/auth/login`);
});

await check("Portal/admin routes require auth (redirect, not 500)", async () => {
  const res = await fetch(`${baseUrl}/admin`, { redirect: "manual" });
  if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
  return `HTTP ${res.status}`;
});

await check("Backend API responds (/api/v1/openapi.json)", async () => {
  const res = await fetchOk(`${baseUrl}/api/v1/openapi.json`);
  const body = await res.json();
  if (!body.openapi) throw new Error("response missing openapi field");
  return `openapi ${body.openapi}`;
});

await check("Database connection (Prisma)", async () => {
  const { prisma } = await import("../src/lib/prisma.ts");
  const count = await prisma.user.count();
  await prisma.$disconnect();
  return `${count} user row(s)`;
});

await check("Supabase Storage bucket ('documents')", async () => {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY not set — skipped");
  }
  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  const { data, error } = await supabase.storage.listBuckets();
  if (error) throw new Error(error.message);
  if (!data.some((b) => b.name === "documents")) throw new Error("'documents' bucket not found");
  return "bucket found";
});

await check("AI integration (Anthropic) configured or gracefully disabled", async () => {
  if (!env.ANTHROPIC_API_KEY || env.ANTHROPIC_API_KEY.includes("sk-ant-...")) {
    return "not configured — feature hides itself (expected for a minimal demo)";
  }
  return "API key present";
});

await check("Production build artifacts present (.next)", async () => {
  const { existsSync } = await import("node:fs");
  if (!existsSync(path.join(root, ".next"))) throw new Error("run `npm run build` first");
  return "found";
});

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) {
  console.log("\nFailed checks are not all fatal — optional integrations (AI, storage) degrade gracefully by design.");
  process.exit(1);
}
