import { embed, embedMany, type EmbeddingModel } from "ai";
import { ollama } from "ollama-ai-provider-v2";
import { prisma } from "@lantern/db";

// bge-m3 returns 1024 numbers. This must match vector(1024) in the Chunk schema.
const defaultModel = ollama.embedding("bge-m3");

// One text, e.g. the user's search question.
export async function embedQuery(text: string): Promise<number[]> {
  const { embedding } = await embed({ model: defaultModel, value: text });
  return embedding;
}

// Many texts at once, e.g. all chunks of a new document.
export async function embedTexts(
  texts: string[],
  model: EmbeddingModel = defaultModel,
): Promise<number[][]> {
  const { embeddings } = await embedMany({ model, values: texts });
  return embeddings;
}

// Embed every chunk that has no embedding yet, in batches. Returns how many it updated.
// Tests pass a fake model, so they need no Ollama.
export async function embedMissingChunks({
  model = defaultModel,
  batchSize = 64,
}: { model?: EmbeddingModel; batchSize?: number } = {}): Promise<number> {
  let total = 0;
  for (;;) {
    // Prisma can't read or filter Unsupported() columns, so this uses raw SQL.
    const chunks = await prisma.$queryRaw<
      { id: string; text: string }[]
    >`SELECT id, text FROM "Chunk" WHERE embedding IS NULL ORDER BY id LIMIT ${batchSize}`;
    if (chunks.length === 0) {
      return total;
    }

    const embeddings = await embedTexts(
      chunks.map((chunk) => chunk.text),
      model,
    );
    if (embeddings.length !== chunks.length) {
      throw new Error(
        `Expected ${chunks.length} embeddings, got ${embeddings.length}`,
      );
    }

    // pgvector reads "[0.1, 0.2, ...]" text as a vector.
    await prisma.$transaction(
      chunks.map(
        (chunk, i) =>
          prisma.$executeRaw`
            UPDATE "Chunk" SET embedding = ${JSON.stringify(embeddings[i])}::vector
            WHERE id = ${chunk.id}::uuid`,
      ),
    );
    total += chunks.length;
  }
}
