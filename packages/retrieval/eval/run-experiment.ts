// Runs searchChunks on every dataset item and scores the results.
// Run: pnpm --filter @lantern/retrieval eval:run "<what you changed>"
import { LangfuseClient } from "@langfuse/client";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { prisma } from "@lantern/db";
import { searchChunks, type SearchHit } from "../src/search";
import { DATASET } from "./questions";

if (!process.env.DATABASE_URL?.endsWith("/lantern_eval")) {
  throw new Error("DATABASE_URL must point to the lantern_eval database");
}

const K = 5;
const description = process.argv[2] ?? "baseline";

// The experiment creates one trace per item. Without a provider, they are lost.
const spanProcessor = new LangfuseSpanProcessor();
new NodeTracerProvider({ spanProcessors: [spanProcessor] }).register();

const langfuse = new LangfuseClient();
const dataset = await langfuse.dataset.get(DATASET);

type Expected = { quote: string; file: string };

// Position (0-based) of the first hit that contains the quote, or -1.
const rankOf = (output: SearchHit[], expected: Expected) =>
  output.findIndex((hit) => hit.text.includes(expected.quote));

const result = await dataset.runExperiment({
  name: "retrieval",
  description,
  metadata: { k: K, embedding: "bge-m3", maxChars: 1500 },
  maxConcurrency: 4,
  task: async ({ input }) =>
    searchChunks((input as { question: string }).question, K),
  evaluators: [
    async ({ output, expectedOutput }) => {
      const rank = rankOf(output as SearchHit[], expectedOutput as Expected);
      return [
        { name: `hit@${K}`, value: rank >= 0 ? 1 : 0 },
        { name: "reciprocal_rank", value: rank >= 0 ? 1 / (rank + 1) : 0 },
      ];
    },
  ],
  // One number for the whole run: the average of each item score.
  runEvaluators: [
    async ({ itemResults }) => {
      const mean = (name: string) =>
        itemResults.reduce(
          (sum, r) =>
            sum +
            (Number(r.evaluations.find((e) => e.name === name)?.value) || 0),
          0,
        ) / itemResults.length;
      return [
        { name: `hit_rate@${K}`, value: mean(`hit@${K}`) },
        { name: "mrr", value: mean("reciprocal_rank") },
      ];
    },
  ],
});

console.log(await result.format());

// Send everything before the script ends.
await spanProcessor.forceFlush();
await langfuse.flush();
await prisma.$disconnect();
