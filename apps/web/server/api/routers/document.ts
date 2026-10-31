import * as z from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { getTableOfContents } from "@lantern/retrieval";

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
});
