// Dedicated CI configuration only: every secret is generated at runtime.
import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
if (existsSync(".env"))
  throw new Error("Refusing to overwrite an existing .env");
const user = "ci_" + randomBytes(5).toString("hex");
const password = randomBytes(32).toString("hex");
const database = "casamalabar_test";
writeFileSync(
  ".env",
  [
    `POSTGRES_USER=${user}`,
    `POSTGRES_PASSWORD=${password}`,
    `POSTGRES_DB=${database}`,
    `DATABASE_URL=postgresql://${user}:${password}@localhost:5432/${database}`,
    `AUTH_SECRET=${randomBytes(32).toString("hex")}`,
    `ADMIN_EMAIL=admin-${randomBytes(5).toString("hex")}@example.test`,
    `ADMIN_PASSWORD=${randomBytes(32).toString("hex")}`,
    "APP_URL=http://localhost:3000",
    "PAYMENT_PROVIDER=mock",
    "STORAGE_PROVIDER=local",
  ].join("\n") + "\n",
  { mode: 0o600, flag: "wx" },
);
