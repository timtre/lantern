import { prisma } from "@lantern/db";
import { createIngestQueue, createRedisConnection } from "@lantern/queue";
import { putObject } from "@lantern/storage";

const markdown = `# Worker Guide

The Lantern worker runs ingest jobs from a BullMQ queue in Redis.

## Retries

A failed job is tried 3 times. The wait between tries doubles: 5 seconds, then 10 seconds.

## Shutdown

On Ctrl+C the worker finishes its running jobs before it exits.
`;

// 1. The row first, so we have an ID for the storage key.
const document = await prisma.document.create({
  data: { title: "Worker Guide", sourceUri: `test://${Date.now()}` },
});
const storageKey = `documents/${document.id}.md`;

// 2. The file.
await putObject(storageKey, markdown, "text/markdown");
await prisma.document.update({
  where: { id: document.id },
  data: { storageKey },
});

// 3. The job. Only the ID goes into Redis.
const connection = createRedisConnection();
const queue = createIngestQueue(connection);
const job = await queue.add("ingest", { documentId: document.id });
console.log(`Document ${document.id}, job ${job.id}`);

await queue.close();
await connection.quit();
await prisma.$disconnect();
