import { randomUUID } from "node:crypto";
import { prisma } from "@lantern/db";
import { parseMarkdown } from "./parse";

// Replace all sections and chunks of a document with the parsed Markdown.
// Safe to run twice: a retried job first deletes what an earlier try saved.
// Returns the number of chunks. Their embeddings are still empty.
export async function ingestMarkdown(
  documentId: string,
  markdown: string,
): Promise<number> {
  const { sections, chunks } = parseMarkdown(markdown);

  // The parser links items by position. We pick the section IDs now,
  // so a child can point to its parent in the same insert.
  const sectionIds = sections.map(() => randomUUID());
  const idOf = (ordinal: number | null) =>
    ordinal === null ? null : sectionIds[ordinal]!;

  await prisma.$transaction(async (tx) => {
    await tx.chunk.deleteMany({ where: { documentId } });
    await tx.section.deleteMany({ where: { documentId } });

    await tx.section.createMany({
      data: sections.map((section) => ({
        id: sectionIds[section.ordinal]!,
        documentId,
        parentId: idOf(section.parentOrdinal),
        level: section.level,
        title: section.title,
        path: section.path,
        ordinal: section.ordinal,
        startChunk: section.startChunk,
        endChunk: section.endChunk,
      })),
    });

    await tx.chunk.createMany({
      data: chunks.map((chunk) => ({
        documentId,
        sectionId: idOf(chunk.sectionOrdinal),
        ordinal: chunk.ordinal,
        text: chunk.text,
      })),
    });
  });

  return chunks.length;
}
