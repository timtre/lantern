import { createIngestQueue, createRedisConnection } from "@lantern/queue";

const connection = createRedisConnection();
const queue = createIngestQueue(connection);

// A fake ID. The worker only logs it for now.
const job = await queue.add("ingest", { documentId: "test-123" });
console.log(`Added job ${job.id}`);

await queue.close();
await connection.quit();
