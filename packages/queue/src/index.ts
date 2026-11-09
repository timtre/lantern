import { Queue } from "bullmq";
import { Redis } from "ioredis";

// Web adds jobs to this queue. The worker takes jobs from it.
export const INGEST_QUEUE = "ingest";

// The data in one job. Keep it small: only IDs, not the file content.
export type IngestJob = {
  documentId: string;
};

export function createRedisConnection(): Redis {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error("REDIS_URL is not set");
  }
  // BullMQ workers wait on Redis with blocking commands. They need this to be null.
  return new Redis(url, { maxRetriesPerRequest: null });
}

export function createIngestQueue(connection: Redis): Queue<IngestJob> {
  return new Queue<IngestJob>(INGEST_QUEUE, {
    connection,
    defaultJobOptions: {
      // Try 3 times. Wait 5 s, then 10 s between tries.
      attempts: 3,
      backoff: { type: "exponential", delay: 5_000 },
      // Keep only the newest jobs in Redis. Redis holds everything in memory.
      removeOnComplete: { count: 1000 },
      removeOnFail: { count: 5000 },
    },
  });
}
