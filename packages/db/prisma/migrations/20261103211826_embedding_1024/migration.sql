-- Prisma can't see size changes inside Unsupported(), so this migration is hand-written.
-- The HNSW index depends on the column type: drop it, change the type, rebuild it.

DROP INDEX "Chunk_embedding_idx";
ALTER TABLE "Chunk" ALTER COLUMN "embedding" TYPE vector(1024);
CREATE INDEX "Chunk_embedding_idx" ON "Chunk" USING hnsw ("embedding" vector_cosine_ops);
