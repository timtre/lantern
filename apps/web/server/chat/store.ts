import type { UIMessage } from "ai";
import { prisma, type Prisma } from "@lantern/db";

// Returns the saved messages, or null if the chat belongs to another user.
// Creates the chat on its first message.
export async function loadOrCreateConversation(
  id: string,
  userId: string,
  title: string,
): Promise<UIMessage[] | null> {
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!conversation) {
    await prisma.conversation.create({ data: { id, userId, title } });
    return [];
  }
  // Authorization: being logged in isn't enough. The chat must be yours.
  if (conversation.userId !== userId) {
    return null;
  }
  return conversation.messages.map((message) => ({
    id: message.id,
    role: message.role,
    // We wrote these parts ourselves, and the route validates them again.
    parts: message.parts as unknown as UIMessage["parts"],
  }));
}

// For the chat page: [] for a new chat, null if it belongs to another user.
export async function loadConversation(
  id: string,
  userId: string,
): Promise<UIMessage[] | null> {
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!conversation) {
    return [];
  }
  if (conversation.userId !== userId) {
    return null;
  }
  return conversation.messages.map((message) => ({
    id: message.id,
    role: message.role,
    parts: message.parts as unknown as UIMessage["parts"],
  }));
}

// create, not upsert: a client-ckosen ID must never overwrite an existing message.
export async function saveMessage(conversationId: string, message: UIMessage) {
  await prisma.$transaction([
    prisma.message.create({
      data: {
        id: message.id,
        conversationId,
        role: message.role,
        parts: message.parts as unknown as Prisma.InputJsonValue,
      },
    }),
    // Nump updatedAt so the chat moves to the top of the list.
    prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    }),
  ]);
}
