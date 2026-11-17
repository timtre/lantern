// Sends eval/questions.json to Langfuse as the dataset "retrieval-nextjs".
// Run: pnpm --filter @lantern/retrieval eval:upload
import { LangfuseClient } from "@langfuse/client";
import { DATASET, loadQuestions } from "./questions";

const questions = await loadQuestions();
const langfuse = new LangfuseClient();

await langfuse.api.datasets.create({
  name: DATASET,
  description:
    "Questions about the Next.js Getting Started docs (eval/corpus).",
});

for (const q of questions) {
  // A fixed id: running the script again updates the item, no duplicates.
  await langfuse.api.datasetItems.create({
    datasetName: DATASET,
    id: `${DATASET}-${q.id}`,
    input: { question: q.question },
    expectedOutput: { quote: q.expectedQuote, file: q.file },
  });
}

console.log(`Uploaded ${questions.length} items to "${DATASET}".`);
