import { describe, expect, it } from "vitest";
import { parseMarkdown } from "./parse";

describe("parseMarkdown", () => {
  it("puts text before the first heading in no section", () => {
    const { sections, chunks } = parseMarkdown("Hello\n\n# Title\n\nBody");

    expect(sections).toHaveLength(1);
    expect(chunks).toEqual([
      { ordinal: 0, sectionOrdinal: null, text: "Hello" },
      { ordinal: 1, sectionOrdinal: 0, text: "Body" },
    ]);
  });

  it("builds the section tree with paths and chunk ranges", () => {
    const markdown = [
      "# A",
      "",
      "a text",
      "",
      "## B",
      "",
      "b text",
      "",
      "## C",
      "",
      "c text",
      "",
      "# D",
      "",
      "d text",
    ].join("\n");

    const { sections } = parseMarkdown(markdown);

    expect(sections).toMatchObject([
      {
        title: "A",
        path: "1",
        parentOrdinal: null,
        startChunk: 0,
        endChunk: 2,
      },
      { title: "B", path: "1.1", parentOrdinal: 0, startChunk: 1, endChunk: 1 },
      { title: "C", path: "1.2", parentOrdinal: 0, startChunk: 2, endChunk: 2 },
      {
        title: "D",
        path: "2",
        parentOrdinal: null,
        startChunk: 3,
        endChunk: 3,
      },
    ]);
  });

  it("does not treat # inside a code block as a heading", () => {
    const markdown = [
      "# Setup",
      "",
      "```sh",
      "# install it",
      "pnpm i",
      "```",
    ].join("\n");

    const { sections, chunks } = parseMarkdown(markdown);

    expect(sections).toHaveLength(1);
    expect(chunks[0]?.text).toContain("# install it");
  });

  it("finds setext headings, but not a divider after an empty line", () => {
    const markdown = "Big\n===\n\nSmall\n---\n\ntext\n\n---\n\nmore";

    const { sections } = parseMarkdown(markdown);

    expect(sections.map((s) => [s.level, s.title])).toEqual([
      [1, "Big"],
      [2, "Small"],
    ]);
  });

  it("keeps a # at the end of a title when no space comes before it", () => {
    const { sections } = parseMarkdown("# Scripts in C#\n\n## Install ##");

    expect(sections.map((s) => s.title)).toEqual(["Scripts in C#", "Install"]);
  });

  it("never makes a chunk longer than maxChars", () => {
    const longParagraph = "x".repeat(40);

    const { chunks } = parseMarkdown(longParagraph, 15);

    expect(chunks.map((chunk) => chunk.text.length)).toEqual([15, 15, 10]);
  });
});
