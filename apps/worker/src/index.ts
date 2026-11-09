import { Worker } from "bullmq";
import {
  createRedisConnection,
  INGEST_QUEUE,
  type IngestJob,
} from "@lantern/queue";

const connection = createRedisConnection();

// For now the job only logs. Step 7.4 puts the real ingest work here.
const worker = new Worker<IngestJob>(
  INGEST_QUEUE,
  async (job) => {
    console.log(`Job ${job.id}: ingest document ${job.data.documentId}`);
  },
  { connection, concurrency: 2 },
);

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
  process.exit(0);
}
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
