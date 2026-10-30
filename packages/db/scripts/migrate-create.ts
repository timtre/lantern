import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

// Prisma can't model the HNSW index, so every new migration tries to drop it.
// This wrapper creates the migration, then removes that DROP INDEX statement.
const MIGRATIONS_DIR = "prisma/migrations";
const DROP_HNSW = /-- DropIndex\nDROP INDEX "Chunk_embedding_idx";\n*/g;

const result = spawnSync(
  "prisma",
  ["migrate", "dev", "--create-only", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

// Migration folders start with a timestamp, so the last one is the newest.
const latest = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()
  .at(-1);
if (!latest) {
  process.exit(0);
}

const file = path.join(MIGRATIONS_DIR, latest, "migration.sql");
const sql = readFileSync(file, "utf8");
const cleaned = sql.replace(DROP_HNSW, "");

if (cleaned === sql) {
  process.exit(0);
}

if (cleaned.trim() === "") {
  rmSync(path.join(MIGRATIONS_DIR, latest), { recursive: true });
  console.log(`Removed ${latest}: it only dropped the HNSW index.`);
} else {
  writeFileSync(file, cleaned);
  console.log(`Kept the HNSW index: removed its DROP INDEX from ${latest}.`);
}
