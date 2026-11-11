import { randomUUID } from "node:crypto";
import { prisma } from "@lantern/db";
import { MockEmbeddingModelV4 } from "ai/test";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { embedMissingChunks } from "./embed";
import { ingestMarkdown } from "./ingest";

// A fake bge-m3: same vector size (1024), no Ollama, same answer every time.
const fakeModel = new MockEmbeddingModelV4({
  doEmbed: async ({ values }) => ({
    embeddings: values.map(() => Array<number>(1024).fill(0.1)),
    warnings: [],
  }),
});

async function countUnembedded() {
  const [row] = await prisma.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count FROM "Chunk" WHERE embedding IS NULL`;
  return row?.count;
}

// Start every test with empty tables. Chunks go with their document (cascade).
beforeEach(async () => {
  await prisma.document.deleteMany();
});

// Close the connection pool, so Vitest can stop.
afterAll(async () => {
  await prisma.$disconnect();
});

describe("embedMissingChunks", () => {
  it("embeds every chunk, across several batches", async () => {
    const doc = await prisma.document.create({
      data: { title: "Test", sourceUri: `test://${randomUUID()}` },
    });
    await ingestMarkdown(doc.id, "# A\n\none\n\n# B\n\ntwo\n\n# C\n\nthree");
    expect(await countUnembedded()).toBe(3);

    const updated = await embedMissingChunks({
      model: fakeModel,
      batchSize: 2,
    });

    expect(updated).toBe(3);
    expect(await countUnembedded()).toBe(0);
  });

  it("does nothing when all chunks have embeddings", async () => {
    expect(await embedMissingChunks({ model: fakeModel })).toBe(0);
  });
});
