import * as z from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  getTableOfContents,
  readContext,
  searchChunks,
} from "@lantern/retrieval";
import {
  createDocumentFromUpload,
  documentSummary,
} from "@/server/documents/upload";

// 1 million characters, about 1 MB of Markdown.
const MAX_CONTENT = 1_000_000;

export const documentRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) =>
    ctx.prisma.document.findMany({
      orderBy: { createdAt: "desc" },
      select: documentSummary,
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
    .mutation(({ input }) =>
      createDocumentFromUpload(input.filename, input.content),
    ),
});
