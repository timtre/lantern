import { documentRouter } from "./routers/document";
import { createTRPCRouter } from "./trpc";
import { conversationRouter } from "./routers/conversation";

export const appRouter = createTRPCRouter({
  conversation: conversationRouter,
  document: documentRouter,
});

// The client imports only this type, never the server code.
export type AppRouter = typeof appRouter;
