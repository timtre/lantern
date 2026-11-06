import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";

export const conversationRouter = createTRPCRouter({
  // Only your own chats: the where clause is the authorization check.
  list: protectedProcedure.query(({ ctx }) =>
    ctx.prisma.conversation.findMany({
      where: { userId: ctx.session.user.id },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: { id: true, title: true, updatedAt: true },
    }),
  ),
});
