import { parseMarkdown } from "../src/parse";

const markdown = `Intro text before any heading.

# Setup

Install Node 24.

## Install

Run pnpm install.

\`\`\`bash
# this is a comment, not a heading
pnpm install
\`\`\`

## Configuration

Copy .env.example to .env.

# FAQ

### Deep question

A skipped level still works.
`;

// A small maxChars, so you can see paragraphs being packed into chunks.
const { sections, chunks } = parseMarkdown(markdown, 60);

console.table(sections);
console.table(
  chunks.map((chunk) => ({ ...chunk, text: chunk.text.slice(0, 40) })),
);
