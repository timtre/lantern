import { prisma } from "@lantern/db";

// The model picks the window. Cap it so one call can't pull in a whole document.
const MAX_WINDOW = 5;

export type ReadContextInput =
  { chunkId: string; window?: number } | { sectionId: string };

export type ContextChunk = {
  id: string;
  ordinal: number;
  text: string;
  page: number | null;
};

export type ReadContextResult = {
  documentId: string;
  chunks: ContextChunk[];
};

type ChunkRange = { documentId: string; from: number; to: number };

export async function readContext(
  input: ReadContextInput,
): Promise<ReadContextResult | null> {
  const range =
    "sectionId" in input
      ? await sectionRange(input.sectionId)
      : await chunkRange(input.chunkId, input.window ?? 1);

  if (!range) {
    return null;
  }

  const chunks = await prisma.chunk.findMany({
    where: {
      documentId: range.documentId,
      ordinal: { gte: range.from, lte: range.to },
    },
    orderBy: { ordinal: "asc" },
    select: { id: true, ordinal: true, text: true, page: true },
  });

  return { documentId: range.documentId, chunks };
}

async function chunkRange(
  chunkId: string,
  window: number,
): Promise<ChunkRange | null> {
  const chunk = await prisma.chunk.findUnique({
    where: { id: chunkId },
    select: { documentId: true, ordinal: true },
  });
  if (!chunk) {
    return null;
  }

  const size = Math.min(Math.max(Math.trunc(window), 0), MAX_WINDOW);
  return {
    documentId: chunk.documentId,
    from: chunk.ordinal - size,
    to: chunk.ordinal + size,
  };
}

async function sectionRange(sectionId: string): Promise<ChunkRange | null> {
  const section = await prisma.section.findUnique({
    where: { id: sectionId },
    select: { documentId: true, startChunk: true, endChunk: true },
  });
  if (!section) {
    return null;
  }

  // startChunk..endChunk also covers the chunks of child sections.
  return {
    documentId: section.documentId,
    from: section.startChunk,
    to: section.endChunk,
  };
}
