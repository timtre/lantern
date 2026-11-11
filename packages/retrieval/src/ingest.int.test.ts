import { randomUUID } from "node:crypto";
import { prisma } from "@lantern/db";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ingestMarkdown } from "./ingest";

const markdown = [
  "# Storms",
  "",
  "Close the shutters.",
  "",
  "## Fog",
  "",
  "Ring the bell.",
].join("\n");

function createDocument() {
  return prisma.document.create({
    data: { title: "Test", sourceUri: `test://${randomUUID()}` },
  });
}

// Start every test with empty tables. Sections and chunks go with their document (cascade).
beforeEach(async () => {
  await prisma.document.deleteMany();
});

// Close the connection pool, so Vitest can stop.
afterAll(async () => {
  await prisma.$disconnect();
});

describe("ingestMarkdown", () => {
  it("saves sections and chunks, linked to each other", async () => {
    const doc = await createDocument();

    const count = await ingestMarkdown(doc.id, markdown);

    expect(count).toBe(2);
    const sections = await prisma.section.findMany({
      where: { documentId: doc.id },
      orderBy: { ordinal: "asc" },
    });
    expect(sections.map((s) => s.title)).toEqual(["Storms", "Fog"]);
    expect(sections[1]?.parentId).toBe(sections[0]?.id);

    const chunks = await prisma.chunk.findMany({
      where: { documentId: doc.id },
      orderBy: { ordinal: "asc" },
    });
    expect(chunks.map((c) => c.sectionId)).toEqual(sections.map((s) => s.id));
  });

  it("replaces the old rows when it runs again", async () => {
    const doc = await createDocument();

    await ingestMarkdown(doc.id, markdown);
    await ingestMarkdown(doc.id, markdown);

    expect(await prisma.section.count({ where: { documentId: doc.id } })).toBe(
      2,
    );
    expect(await prisma.chunk.count({ where: { documentId: doc.id } })).toBe(2);
  });
});
