import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export function parseEnvFile(filePath) {
  if (!existsSync(filePath)) return {};
  const out = {};
  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

/** Merges .env.example (defaults) + .env.local (overrides) + process.env (highest priority). */
export function loadEnv(root) {
  return {
    ...parseEnvFile(path.join(root, ".env.example")),
    ...parseEnvFile(path.join(root, ".env.local")),
    ...process.env,
  };
}
