import "server-only";
import { randomUUID } from "node:crypto";
import { prisma, type Prisma } from "@lantern/db";
import { putObject } from "@lantern/storage";
import { getIngestQueue } from "@/server/queue";

// The fields the UI shows for a document. `list` and `upload` both return this.
export const documentSummary = {
  id: true,
  title: true,
  status: true,
  error: true,
  createdAt: true,
} satisfies Prisma.DocumentSelect;

// Save the file, create the row, start the ingest job. In this order:
// the worker must find both the row and the file when it starts.
export async function createDocumentFromUpload(
  filename: string,
  content: string,
) {
  const uploadId = randomUUID();
  const storageKey = `documents/${uploadId}.md`;

  // 1. The file first. If this fails, nothing is saved.
  await putObject(storageKey, content, "text/markdown");

  // 2. The row, already pointing to the file. Status is "pending" by default.
  const document = await prisma.document.create({
    data: {
      title: titleOf(filename, content),
      sourceUri: `upload://${uploadId}/${filename}`,
      storageKey,
    },
    select: documentSummary,
  });

  // 3. The job. If it can't be added, don't leave the document "pending" forever.
  try {
    await getIngestQueue().add("ingest", { documentId: document.id });
  } catch (error) {
    await prisma.document.update({
      where: { id: document.id },
      data: { status: "failed", error: "Could not start processing" },
    });
    throw error;
  }

  return document;
}

// The first "# " heading, else the file name without .md.
export function titleOf(filename: string, content: string): string {
  const heading = /^#\s+(.+)$/m.exec(content)?.[1]?.trim();
  return (heading ?? filename.replace(/\.(md|markdown)$/i, "")).slice(0, 200);
}
