import fs from "node:fs";

/** Minimal .env loader for CLI scripts (Next.js loads .env files itself). */
export function loadEnv(file = process.env.ENV_FILE ?? ".env.local") {
  for (const f of [file, ".env"]) {
    if (!fs.existsSync(f)) continue;
    for (const line of fs.readFileSync(f, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]] !== undefined) continue;
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}
