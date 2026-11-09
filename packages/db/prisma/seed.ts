import { prisma } from "../src/client";

const SOURCE_URI = "seed://lantern-handbook";

async function main() {
  // Start fresh: deleting the document cascades to its sections and chunks.
  await prisma.document.deleteMany({ where: { sourceUri: SOURCE_URI } });

  const doc = await prisma.document.create({
    data: {
      title: "Lantern Handbook",
      sourceUri: SOURCE_URI,
      status: "ready",
    },
  });

  const intro = await prisma.section.create({
    data: {
      documentId: doc.id,
      level: 1,
      title: "Introduction",
      path: "1",
      ordinal: 0,
      startChunk: 0,
      endChunk: 1,
    },
  });

  const setup = await prisma.section.create({
    data: {
      documentId: doc.id,
      level: 1,
      title: "Setup",
      path: "2",
      ordinal: 1,
      startChunk: 2,
      endChunk: 5,
    },
  });

  const install = await prisma.section.create({
    data: {
      documentId: doc.id,
      parentId: setup.id,
      level: 2,
      title: "Install",
      path: "2.1",
      ordinal: 2,
      startChunk: 2,
      endChunk: 3,
    },
  });

  const config = await prisma.section.create({
    data: {
      documentId: doc.id,
      parentId: setup.id,
      level: 2,
      title: "Configuration",
      path: "2.2",
      ordinal: 3,
      startChunk: 4,
      endChunk: 5,
    },
  });

  const chunks = [
    {
      sectionId: intro.id,
      page: 1,
      text: "Lantern lets you chat with an LLM over your documents.",
    },
    {
      sectionId: intro.id,
      page: 1,
      text: "The model can search chunks, read context and read a table of contents.",
    },
    {
      sectionId: install.id,
      page: 2,
      text: "Install Node 24 and enable Corepack to get pnpm.",
    },
    {
      sectionId: install.id,
      page: 2,
      text: "Run pnpm install in the repository root.",
    },
    {
      sectionId: config.id,
      page: 3,
      text: "Copy .env.example to .env and set DATABASE_URL.",
    },
    {
      sectionId: config.id,
      page: 3,
      text: "Start Postgres and Redis with pnpm db:up.",
    },
  ];

  // The array index becomes the gapless ordinal: 0, 1, 2, ...
  await prisma.chunk.createMany({
    data: chunks.map((chunk, ordinal) => ({
      ...chunk,
      documentId: doc.id,
      ordinal,
    })),
  });

  console.log(
    `Seeded "${doc.title}" with 4 sections and ${chunks.length} chunks.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
