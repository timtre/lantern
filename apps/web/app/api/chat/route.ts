import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { getServerAuthSession } from "@/server/auth";
import { chatTools } from "@/server/chat/tools";

const INSTRUCTIONS = `You answer questions about the user's document library. Use the tools to find information. Do not answer from memory.
Start with searchChunks. Use readChunkContext or readSection when a hit needs more context. Cite the document title and page for each fact.
If the documents don't contain the answer, say so.`;

export async function POST(req: Request) {
  const session = await getServerAuthSession();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: openai("gpt-5.4-mini"),
    instructions: INSTRUCTIONS,
    messages: await convertToModelMessages(messages),
    tools: chatTools,
    // One step = one model call. Stop the tool loop after 8 so it can't run forever.
    stopWhen: isStepCount(8),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream, tools: chatTools }),
  });
}
