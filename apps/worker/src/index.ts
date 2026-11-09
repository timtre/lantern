import { Worker } from "bullmq";
import {
  createRedisConnection,
  INGEST_QUEUE,
  type IngestJob,
} from "@lantern/queue";
import { prisma } from "@lantern/db";
import { processIngestJob } from "./ingest-job";

const connection = createRedisConnection();

const worker = new Worker<IngestJob>(INGEST_QUEUE, processIngestJob, {
  connection,
  concurrency: 2,
});

worker.on("completed", (job) => console.log(`Job ${job.id} completed`));
worker.on("failed", (job, error) =>
  console.error(`Job ${job?.id} failed:`, error.message),
);

console.log(`Worker is waiting for jobs on queue "${INGEST_QUEUE}"`);

// Ctrl+C (SIGINT) or a stop from Docker (SIGTERM): finish the running jobs, then exit.
async function shutdown() {
  console.log("Shutting down…");
  await worker.close();
  await connection.quit();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
