// Applies migrations/*.sql, in filename order, against DATABASE_URL.
// Tracks what's already been applied in a schema_migrations table so
// re-running is a no-op for files already run. No psql dependency —
// just Node + the same `postgres` package the app uses.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import postgres from "postgres";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL must be set");
  process.exit(1);
}

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations");
const isLocal = connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
const sql = postgres(connectionString, { ssl: isLocal ? false : "require" });

async function main() {
  await sql`
    create table if not exists schema_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    )
  `;

  const applied = new Set((await sql`select filename from schema_migrations`).map((r) => r.filename));
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`skip  ${file} (already applied)`);
      continue;
    }
    const contents = readFileSync(path.join(migrationsDir, file), "utf-8");
    console.log(`apply ${file}`);
    await sql.begin(async (tx) => {
      await tx.unsafe(contents);
      await tx`insert into schema_migrations (filename) values (${file})`;
    });
  }

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
