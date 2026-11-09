// Tools the chat model uses to read the library.
export {
  readContext,
  type ContextChunk,
  type ReadContextInput,
  type ReadContextResult,
} from "./context";
export { getTableOfContents, type TableOfContents, type TocEntry } from "./toc";
export { embedMissingChunks, embedQuery, embedTexts } from "./embed";
export { searchChunks, type SearchHit } from "./search";
export { parseMarkdown } from "./parse";
export type { ParsedChunk, ParsedDocument, ParsedSection } from "./parse";
export { ingestMarkdown } from "./ingest";
