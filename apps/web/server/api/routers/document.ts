import * as z from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { getTableOfContents, readContext } from "@lantern/retrieval";

export const documentRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) =>
    ctx.prisma.document.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, createdAt: true },
    }),
  ),
  byId: protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .query(({ ctx, input }) =>
      ctx.prisma.document.findUnique({ where: { id: input.id } }),
    ),
  toc: protectedProcedure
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
});
