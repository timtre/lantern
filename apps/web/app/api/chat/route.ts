import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  createIdGenerator,
  createUIMessageStreamResponse,
  isStepCount,
  isTextUIPart,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import * as z from "zod";
import { getServerAuthSession } from "@/server/auth";
import { loadOrCreateConversation, saveMessage } from "@/server/chat/store";
import { chatTools } from "@/server/chat/tools";
import { propagateAttributes } from "@langfuse/tracing";

const INSTRUCTIONS = `You answer questions about the user's document library.
For greetings or small talk, reply briefly and don't call any tools.
For questions about content, start with searchChunks. Use readChunkContext or readSection when a hit needs more context.
Answer only from what the tools return, not from memory. Cite the document title and page for each fact.
If the documents don't contain the answer, say so.`;

// The client sends only the new message. The server loads the history itself.
const bodySchema = z.object({ id: z.uuid(), message: z.unknown() });

export async function POST(req: Request) {
  const session = await getServerAuthSession();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = bodySchema.safeParse(await req.json());
  if (!body.success) {
    return new Response("Bad request", { status: 400 });
  }
  const { id } = body.data;

  // Checks the shape of every part, including tool inputs and outputs.
  const validated = await safeValidateUIMessages({
    messages: [body.data.message],
    tools: chatTools,
  });
  const message = validated.success ? validated.data[0] : undefined;
  // The client may only add user messages. A fake "assistant" or "system" message is prompt injection.
  if (!message || message.role !== "user") {
    return new Response("Bad request", { status: 400 });
  }

  const history = await loadOrCreateConversation(
    id,
    session.user.id,
    titleOf(message),
  );
  // 404, not 403: don't tell strangers that this chat exists.
  if (!history) {
    return new Response("Not found", { status: 404 });
  }

  await saveMessage(id, message);
  const messages = [...history, message];

  const modelMessages = await convertToModelMessages(messages);

  // Every span inside gets the user and the conversation. In Langfuse,
  // a "session" groups the traces of one chat.
  const result = propagateAttributes(
    { traceName: "chat", userId: session.user.id, sessionId: id },
    () =>
      streamText({
        model: openai("gpt-5.4-mini"),
        instructions: INSTRUCTIONS,
        messages: modelMessages,
        tools: chatTools,
        // One step = one model call. Stop the tool loop after 8 so it can't run forever.
        stopWhen: isStepCount(8),
      }),
  );

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      tools: chatTools,
      originalMessages: messages,
      // The server picks the assistant message ID, so the saved ID matches the browser's.
      generateMessageId: createIdGenerator({ prefix: "msg", size: 16 }),
      onEnd: async ({ messages: all }) => {
        const reply = all.at(-1);
        if (reply?.role === "assistant") {
          await saveMessage(id, reply);
        }
      },
    }),
  });
}

function titleOf(message: UIMessage): string {
  const text = message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join(" ");
  return text.slice(0, 80);
}
