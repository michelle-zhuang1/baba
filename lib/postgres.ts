import postgres from "postgres";

let sql: ReturnType<typeof postgres> | null = null;

export function getSql() {
  if (!sql) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL must be set");

    const isLocal = connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
    sql = postgres(connectionString, { ssl: isLocal ? false : "require" });
  }

  return sql;
}
