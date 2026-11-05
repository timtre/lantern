import { tool } from "ai";
import * as z from "zod";
import {
  getTableOfContents,
  readContext,
  searchChunks,
} from "@lantern/retrieval";

// No optional fields or unions: OpenAI's strict tool schemas reject them.
// That's why "read context" is split into readChunkContext and readSection.
export const chatTools = {
  searchChunks: tool({
    description:
      "Semantic search over all documents. Returns the best chunks with chunkId, documentId, sectionId, page and score (higher is better). Start here.",
    inputSchema: z.object({
      query: z.string().describe("What to look for, in natural language."),
    }),
    execute: ({ query }) => searchChunks(query, 8),
  }),
  readChunkContext: tool({
    description:
      "Read a chunk plus its neighbours, to see the full passage around a search hit.",
    inputSchema: z.object({
      chunkId: z.uuid().describe("A chunkId from searchChunks."),
      window: z
        .number()
        .int()
        .min(0)
        .max(5)
        .describe("Chunks on each side. Use 1 unless you need more."),
    }),
    execute: (input) => readContext(input),
  }),
  readSection: tool({
    description: "Read every chunk of one section, including its sub-sections.",
    inputSchema: z.object({
      sectionId: z
        .uuid()
        .describe("A sectionId from searchChunks or getTableOfContents."),
    }),
    execute: (input) => readContext(input),
  }),
  getTableOfContents: tool({
    description:
      "Get a document's sections with sectionId, path, title and level.",
    inputSchema: z.object({
      documentId: z.uuid().describe("A documentId from searchChunks."),
    }),
    execute: ({ documentId }) => getTableOfContents(documentId),
  }),
};
