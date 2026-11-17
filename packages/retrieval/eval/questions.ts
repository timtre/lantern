import { readFile } from "node:fs/promises";

// The Langfuse dataset that holds a copy of questions.json.
export const DATASET = "retrieval-nextjs";

export type Question = {
  id: string;
  question: string;
  expectedQuote: string; // exact text that the right chunk contains
  file: string; // the corpus file it comes from
};

export async function loadQuestions(): Promise<Question[]> {
  const json = await readFile(
    new URL("./questions.json", import.meta.url),
    "utf8",
  );
  return JSON.parse(json) as Question[];
}
