import { prisma } from "@lantern/db";
import { embedQuery } from "./embed";

// The model picks the limit. Cap it so one call can't flood its context.
const MAX_LIMIT = 20;

export type SearchHit = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  sectionId: string | null;
  ordinal: number;
  text: string;
  page: number | null;
  score: number;
};

export async function searchChunks(
  query: string,
  limit = 5,
): Promise<SearchHit[]> {
  const size = Math.min(Math.max(Math.trunc(limit), 1), MAX_LIMIT);
  const vector = JSON.stringify(await embedQuery(query));

  // <=> is pgvector's cosine distance: 0 = same meaning, 2 = opposite.
  // ORDER BY on it uses the HNSW index. score = 1 - distance, so higher is better.
  return prisma.$queryRaw<
    SearchHit[]
  >`SELECT c.id AS "chunkId", c."documentId", d.title AS "documentTitle", c."sectionId", c.ordinal, c.text, c.page,
    1 - (c.embedding <=> ${vector}::vector) AS score
    FROM "Chunk" c
    JOIN "Document" d ON d.id = c."documentId"
    WHERE c.embedding is NOT NULL
    ORDER BY c.embedding <=> ${vector}::vector
    LIMIT ${size}
    `;
}
