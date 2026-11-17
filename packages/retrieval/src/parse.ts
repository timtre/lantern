// Turns Markdown into sections (from headings) and chunks (pieces of text).
// Pure: no database, no network. Easy to test.

import { chunkText } from "./chunk";
import { fenceTracker } from "./fence";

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

// "# Title", "## Title ##". A closing "#" run needs a space before it,
// so "# C#" keeps its title "C#".
const HEADING = /^ {0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/;
// "===" (level 1) or "---" (level 2) under a one-line paragraph.
const SETEXT_UNDERLINE = /^ {0,3}(=+|-+)\s*$/;
// Lines that start a list, quote or table can't be a setext title.
const NOT_A_TITLE = /^\s*([-*+>|]|\d+[.)])(\s|$)/;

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
  const isCode = fenceTracker();
  let previousWasCode = false;

  // Turn the collected text lines into chunks of the current section.
  function flush() {
    const sectionOrdinal = stack.at(-1)?.section.ordinal ?? null;
    for (const text of chunkText(lines.join("\n"), maxChars)) {
      chunks.push({ ordinal: chunks.length, sectionOrdinal, text });
    }
    lines = [];
  }

  function close(open: OpenSection) {
    open.section.endChunk = chunks.length - 1;
  }

  function openSection(level: number, title: string) {
    flush();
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
      title,
      path: parent ? `${parent.section.path}.${n}` : String(n),
      startChunk: chunks.length,
      endChunk: chunks.length - 1,
    };
    sections.push(section);
    stack.push({ section, children: 0 });
  }

  for (const line of markdown.split(/\r?\n/)) {
    // A "# comment" inside a code block is not a heading.
    const inCode = isCode(line);
    const atx = inCode ? null : HEADING.exec(line);
    const setext = inCode || previousWasCode ? null : setextLevel(line, lines);
    previousWasCode = inCode;

    if (atx) {
      openSection(atx[1]!.length, atx[2]!);
    } else if (setext) {
      // The title line was already collected as text. Take it back.
      const title = lines.pop()!.trim();
      openSection(setext, title);
    } else {
      lines.push(line);
    }
  }

  flush();
  while (stack.length > 0) close(stack.pop()!);
  return { sections, chunks };
}

// 1 or 2 if `line` underlines the last collected line, else null.
// The title must be a one-line paragraph: an empty line (or nothing) before
// it. So "---" after an empty line stays a divider, not a heading.
function setextLevel(line: string, lines: string[]): number | null {
  const underline = SETEXT_UNDERLINE.exec(line);
  const title = lines.at(-1);
  const before = lines.at(-2);
  if (
    !underline ||
    !title?.trim() ||
    NOT_A_TITLE.test(title) ||
    (before !== undefined && before.trim() !== "")
  ) {
    return null;
  }
  return underline[1]!.startsWith("=") ? 1 : 2;
}
