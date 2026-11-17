import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { parseMarkdown, type ParsedDocument } from "./parse";

// Golden files: the output is saved next to the input. Read it once and
// check it by hand. Then the test fails when the output changes.
// To accept a wanted change: pnpm --filter @lantern/retrieval test -u
describe("parseMarkdown golden files", () => {
  it.each(["hard-cases"])("%s.md", async (name) => {
    const markdown = await readFile(
      new URL(`./__fixtures__/${name}.md`, import.meta.url),
      "utf8",
    );

    // Small maxChars, so the fixture can test the size limit.
    const parsed = parseMarkdown(markdown, 200);

    await expect(render(parsed)).toMatchFileSnapshot(
      `./__fixtures__/${name}.parsed.txt`,
    );
  });
});

// Plain text, not JSON: easy to read in a code review.
function render({ sections, chunks }: ParsedDocument): string {
  const out = ["SECTIONS"];
  for (const s of sections) {
    out.push(
      `${s.path.padEnd(6)} ${"#".repeat(s.level)} ${s.title}  [chunks ${s.startChunk}–${s.endChunk}]`,
    );
  }
  out.push("", "CHUNKS");
  for (const c of chunks) {
    const path =
      c.sectionOrdinal === null ? "(none)" : sections[c.sectionOrdinal]!.path;
    out.push(
      `--- chunk ${c.ordinal} · section ${path} · ${c.text.length} chars ---`,
      c.text,
    );
  }
  return out.join("\n") + "\n";
}
