// Splits the text of one section into chunks of at most maxChars.
// Pure: no database, no network. Easy to test.
//
// Rules:
// - Text is split into blocks at empty lines. A code block is one block,
//   even with empty lines inside.
// - Whole blocks are packed into one chunk while they fit.
// - A block that is too long is cut at a line break, else at the end of a
//   sentence, else at a space. Only one very long word is cut inside.

import { fenceTracker } from "./fence";

export function chunkText(text: string, maxChars: number): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const block of splitIntoBlocks(text)) {
    for (const piece of splitLongBlock(block, maxChars)) {
      if (current && current.length + 2 + piece.length > maxChars) {
        chunks.push(current);
        current = "";
      }
      current = current ? `${current}\n\n${piece}` : piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

// Paragraphs, lists, tables and code blocks. Empty lines end a block,
// but not inside a code block.
function splitIntoBlocks(text: string): string[] {
  const isCode = fenceTracker();
  const blocks: string[] = [];
  let lines: string[] = [];

  const endBlock = () => {
    const block = lines.join("\n").trim();
    if (block) blocks.push(block);
    lines = [];
  };

  for (const line of text.split("\n")) {
    const inCode = isCode(line);
    if (!inCode && line.trim() === "") endBlock();
    else lines.push(line);
  }
  endBlock();
  return blocks;
}

function splitLongBlock(block: string, maxChars: number): string[] {
  const pieces: string[] = [];
  let rest = block;
  while (rest.length > maxChars) {
    // One more character, so a separator right after maxChars still counts.
    const cut = findCut(rest.slice(0, maxChars + 1));
    if (cut > 0) {
      pieces.push(rest.slice(0, cut).trimEnd());
      rest = rest.slice(cut + 1); // drop only the separator itself
    } else {
      pieces.push(rest.slice(0, maxChars));
      rest = rest.slice(maxChars);
    }
  }
  if (rest.trim()) pieces.push(rest);
  return pieces;
}

// The index of the best separator in the window, or -1 if there is none.
function findCut(window: string): number {
  const newline = window.lastIndexOf("\n");
  if (newline > 0) return newline;

  // A sentence end, but only in the second half. Else the piece gets tiny.
  let sentence = -1;
  for (const match of window.matchAll(/[.!?]\s/g)) sentence = match.index + 1;
  if (sentence > window.length / 2) return sentence;

  return window.lastIndexOf(" ");
}
