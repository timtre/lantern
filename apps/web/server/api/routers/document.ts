import * as z from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  getTableOfContents,
  readContext,
  searchChunks,
} from "@lantern/retrieval";
import { randomUUID } from "node:crypto";
import { putObject } from "@lantern/storage";
import { getIngestQueue } from "@/server/queue";

// 1 million characters, about 1 MB of Markdown.
const MAX_CONTENT = 1_000_000;

export const documentRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) =>
    ctx.prisma.document.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        status: true,
        error: true,
        createdAt: true,
      },
    }),
  ),
  byId: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .query(({ ctx, input }) =>
      ctx.prisma.document.findUnique({ where: { id: input.id } }),
    ),
  // The heading tree of one document (its sections), like the contents page of a book.
  tableOfContents: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .query(({ input }) => getTableOfContents(input.id)),
  context: protectedProcedure
    .input(
      z.union([
        z.object({
          chunkId: z.uuid(),
          window: z.number().int().min(0).max(5).optional(),
        }),
        z.object({ sectionId: z.uuid() }),
      ]),
    )
    .query(({ input }) => readContext(input)),
  search: protectedProcedure
    .input(
      z.object({
        query: z.string().trim().min(1).max(500),
        limit: z.number().int().min(1).max(20).optional(),
      }),
    )
    .query(({ input }) => searchChunks(input.query, input.limit)),
  upload: protectedProcedure
    .input(
      z.object({
        filename: z
          .string()
          .trim()
          .min(1)
          .max(255)
          .regex(/\.(md|markdown)$/i, "Only Markdown files"),
        content: z.string().min(1).max(MAX_CONTENT),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const uploadId = randomUUID();
      const storageKey = `documents/${uploadId}.md`;

      // 1. The file first. If this fails, nothing is saved.
      await putObject(storageKey, input.content, "text/markdown");

      // 2. The row, already pointing to the file. Status is "pending" by default.
      const document = await ctx.prisma.document.create({
        data: {
          title: titleOf(input.filename, input.content),
          sourceUri: `upload://${uploadId}/${input.filename}`,
          storageKey,
        },
        select: {
          id: true,
          title: true,
          status: true,
          error: true,
          createdAt: true,
        },
      });

      // 3. The job. If it can't be added, don't leave the document "pending" forever.
      try {
        await getIngestQueue().add("ingest", { documentId: document.id });
      } catch (error) {
        await ctx.prisma.document.update({
          where: { id: document.id },
          data: { status: "failed", error: "Could not start processing" },
        });
        throw error;
      }

      return document;
    }),
});

function titleOf(filename: string, content: string): string {
  const heading = /^#\s+(.+)$/m.exec(content)?.[1]?.trim();
  return (heading ?? filename.replace(/\.(md|markdown)$/i, "")).slice(0, 200);
}
