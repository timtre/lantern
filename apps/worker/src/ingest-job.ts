import { type Job, UnrecoverableError } from "bullmq";
import { prisma } from "@lantern/db";
import type { IngestJob } from "@lantern/queue";
import { embedMissingChunks, ingestMarkdown } from "@lantern/retrieval";
import { getObjectText } from "@lantern/storage";

export async function processIngestJob(job: Job<IngestJob>): Promise<void> {
  const { documentId } = job.data;

  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: { storageKey: true },
  });
  // A retry can't fix these, so tell BullMQ to stop trying.
  if (!document) {
    throw new UnrecoverableError(`Document ${documentId} not found`);
  }
  if (!document.storageKey) {
    throw new UnrecoverableError(`Document ${documentId} has no file`);
  }

  await setStatus(documentId, "processing", null);
  try {
    const markdown = await getObjectText(document.storageKey);
    const chunkCount = await ingestMarkdown(documentId, markdown);
    const embedded = await embedMissingChunks();
    console.log(
      `Document ${documentId}: ${chunkCount} chunks, ${embedded} embedded`,
    );
    await setStatus(documentId, "ready", null);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await setStatus(documentId, "failed", message);
    // Throw again, so BullMQ marks the job as failed and retries it.
    throw error;
  }
}

async function setStatus(
  documentId: string,
  status: "processing" | "ready" | "failed",
  error: string | null,
) {
  // updateMany, not update: no crash if the document was deleted meanwhile.
  await prisma.document.updateMany({
    where: { id: documentId },
    data: { status, error },
  });
}
