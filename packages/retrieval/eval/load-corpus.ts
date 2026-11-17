// Loads the eval corpus into the lantern_eval database: parse, chunk, embed.
// Run: pnpm --filter @lantern/retrieval eval:load
import { readdir, readFile } from "node:fs/promises";
import { prisma } from "@lantern/db";
import { embedMissingChunks } from "../src/embed";
import { ingestMarkdown } from "../src/ingest";

// This script deletes all documents. Never let it touch the dev database.
if (!process.env.DATABASE_URL?.endsWith("/lantern_eval")) {
  throw new Error("DATABASE_URL must point to the lantern_eval database");
}

const corpus = new URL("./corpus/", import.meta.url);
const files = (await readdir(corpus)).filter((f) => f.endsWith(".md")).sort();

// Start clean, so every run builds the same index.
await prisma.document.deleteMany();

for (const file of files) {
  const markdown = await readFile(new URL(file, corpus), "utf8");
  const document = await prisma.document.create({
    data: {
      title: titleOf(file, markdown),
      sourceUri: `eval://nextjs/${file}`,
      status: "ready",
    },
  });
  const count = await ingestMarkdown(document.id, markdown);
  console.log(`${file}: ${count} chunks`);
}

const embedded = await embedMissingChunks();
console.log(`Embedded ${embedded} chunks.`);
await prisma.$disconnect();

// The "title:" line of the front matter, else the file name.
function titleOf(file: string, markdown: string): string {
  return /^title:\s*(.+)$/m.exec(markdown)?.[1]?.trim() ?? file;
}
