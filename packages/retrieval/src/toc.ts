import { prisma } from "@lantern/db";

export type TocEntry = {
  sectionId: string;
  path: string;
  title: string;
  level: number;
};

export type TableOfContents = {
  documentId: string;
  title: string;
  entries: TocEntry[];
};

// Sections in reading order. `path` ("2.1") and `level` already show the tree,
// so a flat list is enough for the model to read.
export async function getTableOfContents(
  documentId: string,
): Promise<TableOfContents | null> {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      id: true,
      title: true,
      sections: {
        orderBy: { ordinal: "asc" },
        select: { id: true, path: true, title: true, level: true },
      },
    },
  });

  if (!document) {
    return null;
  }

  return {
    documentId: document.id,
    title: document.title,
    entries: document.sections.map(({ id, ...section }) => ({
      sectionId: id,
      ...section,
    })),
  };
}
