import { execSync } from "node:child_process";
import fs from "node:fs";
import pg from "pg";

/** Fresh database + storage for every run: drop, migrate, seed, enable all gateways. */
async function resetTestDatabase() {
  const admin = new pg.Client({ connectionString: "postgres://shipfold:shipfold@localhost:5432/postgres" });
  await admin.connect();
  await admin.query("drop database if exists shipfold_test with (force)");
  await admin.query("create database shipfold_test");
  await admin.end();
  fs.rmSync("storage-test", { recursive: true, force: true });
  const env = { ...process.env, ENV_FILE: ".env.test" };
  execSync("npx tsx --conditions=react-server scripts/migrate.ts", { env, stdio: "inherit" });
  execSync("npx tsx --conditions=react-server scripts/seed.ts", { env, stdio: "inherit" });
  const db = new pg.Client({ connectionString: "postgres://shipfold:shipfold@localhost:5432/shipfold_test" });
  await db.connect();
  await db.query(`insert into settings (key, value) values ('site', '{"payments":{"stripe":true,"paypal":true,"mpesa":true,"paystack":true},"supportEmail":"support@test.local"}')
    on conflict (key) do update set value = excluded.value`);
  await db.end();
}

await resetTestDatabase();
