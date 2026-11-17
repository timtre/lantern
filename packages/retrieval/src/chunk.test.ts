import { describe, expect, it } from "vitest";
import { chunkText } from "./chunk";

// All words, in order. Chunking may change the whitespace, but never the words.
const words = (text: string) => text.split(/\s+/).filter(Boolean);

describe("chunkText", () => {
  it("packs whole paragraphs into one chunk while they fit", () => {
    const chunks = chunkText("one\n\ntwo\n\nthree", 10);

    expect(chunks).toEqual(["one\n\ntwo", "three"]);
  });

  it("keeps a code block together, even with empty lines inside", () => {
    const code = "```sh\npnpm install\n\npnpm dev\n```";
    const chunks = chunkText(`Some intro text here.\n\n${code}`, 40);

    expect(chunks).toEqual(["Some intro text here.", code]);
  });

  it("cuts a long paragraph at a space, never inside a word", () => {
    const text = "alpha beta gamma delta epsilon zeta eta theta";
    const chunks = chunkText(text, 20);

    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(20);
      expect(text).toMatch(new RegExp(`(^|\\s)${chunk}(\\s|$)`));
    }
    expect(words(chunks.join(" "))).toEqual(words(text));
  });

  it("prefers a sentence end in the second half of the window", () => {
    const chunks = chunkText("First sentence here. Second one follows", 30);

    expect(chunks[0]).toBe("First sentence here.");
  });

  it("cuts a long code block at a line break", () => {
    const code = ["```", "line one", "line two", "line three", "```"].join(
      "\n",
    );
    const chunks = chunkText(code, 20);

    expect(chunks).toEqual(["```\nline one", "line two\nline three", "```"]);
  });

  it("cuts one very long word at maxChars", () => {
    expect(chunkText("x".repeat(40), 15).map((c) => c.length)).toEqual([
      15, 15, 10,
    ]);
  });

  it("never loses a word and never goes over maxChars", () => {
    const text = [
      "Lantern splits every document into sections and chunks.",
      "",
      "```ts",
      "const a = 1;",
      "",
      "const b = 2;",
      "```",
      "",
      "- a list item",
      "- another list item that is a bit longer than the others",
    ].join("\n");

    for (const maxChars of [20, 50, 100, 1000]) {
      const chunks = chunkText(text, maxChars);
      expect(words(chunks.join("\n"))).toEqual(words(text));
      for (const chunk of chunks) {
        expect(chunk.length).toBeLessThanOrEqual(maxChars);
      }
    }
  });
});
