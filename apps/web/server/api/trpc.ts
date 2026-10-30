import { prisma } from "@lantern/db";
import { initTRPC, TRPCError } from "@trpc/server";
import { cache } from "react";
import superjson from "superjson";
import { getServerAuthSession } from "@/server/auth";

// Runs once per request. Everything here is available as `ctx`in procedures.
export const createTRPCContext = cache(async () => {
  const session = await getServerAuthSession();
  return { prisma, session };
});

const t = initTRPC
  .context<Awaited<ReturnType<typeof createTRPCContext>>>()
  .create({
    // Keep Date, Map and Set intact between server and client.
    transformer: superjson,
  });

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;

// Anyone can call this.
export const publicProcedure = t.procedure;

// Only logged-in users. Inside, ctx.session is never null.
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({ ctx: { ...ctx, session: ctx.session } });
});
