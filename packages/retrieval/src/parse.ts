// Turns Markdown into sections (from # headings) and chunks (pieces of text).
// Pure: no database, no network. Easy to test.

export type ParsedSection = {
  ordinal: number; // position in the document: 0, 1, 2, …
  parentOrdinal: number | null;
  level: number; // 1 for #, 2 for ##, …
  title: string;
  path: string; // "2.1" = first child of the second top-level section
  startChunk: number;
  endChunk: number; // inclusive. Smaller than startChunk = no text.
};

export type ParsedChunk = {
  ordinal: number;
  sectionOrdinal: number | null; // null = text before the first heading
  text: string;
};

export type ParsedDocument = {
  sections: ParsedSection[];
  chunks: ParsedChunk[];
};

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;

type OpenSection = { section: ParsedSection; children: number };

export function parseMarkdown(
  markdown: string,
  maxChars = 1500,
): ParsedDocument {
  const sections: ParsedSection[] = [];
  const chunks: ParsedChunk[] = [];
  // The chain of sections we are inside now, e.g. [Setup, Install].
  const stack: OpenSection[] = [];
  let topLevelCount = 0;
  let lines: string[] = [];
  let inCodeBlock = false;

  // Turn the collected text lines into chunks of the current section.
  function flush() {
    const sectionOrdinal = stack.at(-1)?.section.ordinal ?? null;
    for (const text of splitIntoChunks(lines.join("\n"), maxChars)) {
      chunks.push({ ordinal: chunks.length, sectionOrdinal, text });
    }
    lines = [];
  }

  function close(open: OpenSection) {
    open.section.endChunk = chunks.length - 1;
  }

  for (const line of markdown.split(/\r?\n/)) {
    // A "# comment" inside a code block is not a heading.
    if (FENCE.test(line)) inCodeBlock = !inCodeBlock;
    const match = inCodeBlock ? null : HEADING.exec(line);
    if (!match) {
      lines.push(line);
      continue;
    }

    flush();
    const level = match[1]!.length;
    // A new heading closes every open section at the same or a deeper level.
    while ((stack.at(-1)?.section.level ?? 0) >= level) {
      close(stack.pop()!);
    }

    const parent = stack.at(-1);
    const n = parent ? ++parent.children : ++topLevelCount;
    const section: ParsedSection = {
      ordinal: sections.length,
      parentOrdinal: parent?.section.ordinal ?? null,
      level,
      title: match[2]!,
      path: parent ? `${parent.section.path}.${n}` : String(n),
      startChunk: chunks.length,
      endChunk: chunks.length - 1,
    };
    sections.push(section);
    stack.push({ section, children: 0 });
  }

  flush();
  while (stack.length > 0) close(stack.pop()!);
  return { sections, chunks };
}

// Pack whole paragraphs into chunks of at most maxChars.
function splitIntoChunks(text: string, maxChars: number): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);

  const chunks: string[] = [];
  let current = "";
  for (const paragraph of paragraphs) {
    for (const piece of hardSplit(paragraph, maxChars)) {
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

// Last resort for one paragraph that is longer than maxChars.
function hardSplit(text: string, maxChars: number): string[] {
  const pieces: string[] = [];
  for (let i = 0; i < text.length; i += maxChars) {
    pieces.push(text.slice(i, i + maxChars));
  }
  return pieces;
}
