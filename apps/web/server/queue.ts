import "server-only";
import type { Queue } from "bullmq";
import {
  createIngestQueue,
  createRedisConnection,
  type IngestJob,
} from "@lantern/queue";

// Keep one queue across Next.js hot reloads in dev, like the Prisma client.
const globalForQueue = globalThis as unknown as {
  ingestQueue?: Queue<IngestJob>;
};

// Made on first use, not on import. ioredis connects as soon as it is created,
// and `next build` imports this file without a running Redis.
export function getIngestQueue(): Queue<IngestJob> {
  globalForQueue.ingestQueue ??= createIngestQueue(createRedisConnection());
  return globalForQueue.ingestQueue;
}
