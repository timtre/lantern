"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  getToolName,
  isTextUIPart,
  isToolUIPart,
  type UIMessage,
} from "ai";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { Streamdown } from "streamdown";

export function Chat({
  id,
  initialMessages = [],
}: {
  id: string;
  initialMessages?: UIMessage[];
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { messages, sendMessage, status, stop, error } = useChat({
    id,
    messages: initialMessages,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      // Send only the new message. The server loads the history from the database.
      prepareSendMessagesRequest: ({ id, messages }) => ({
        body: { id, message: messages.at(-1) },
      }),
    }),
    // A new chat or a new reply changes the sidebar order, so refetch it.
    onFinish: () => {
      void queryClient.invalidateQueries({
        queryKey: trpc.conversation.list.queryKey(),
      });
    },
  });

  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={
            message.role === "user"
              ? "self-end rounded-lg bg-neutral-100 px-3 py-2 dark:bg-neutral-800"
              : "self-start"
          }
        >
          {message.parts.map((part, i) => {
            if (isTextUIPart(part)) {
              // Only the model writes Markdown. Show user text as typed.
              return message.role === "assistant" ? (
                <Streamdown key={i}>{part.text}</Streamdown>
              ) : (
                <p key={i} className="whitespace-pre-wrap">
                  {part.text}
                </p>
              );
            }
            // Show each tool call, so you can watch the model work.
            if (isToolUIPart(part)) {
              const mark =
                part.state === "output-available"
                  ? "✓"
                  : part.state === "output-error"
                    ? "✗"
                    : "…";
              return (
                <p key={i} className="text-sm text-neutral-500">
                  🔧 {getToolName(part)} {mark}
                </p>
              );
            }
            return null;
          })}
        </div>
      ))}

      {error && (
        <p className="text-red-500">Something went wrong: {error.message}</p>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          void sendMessage({ text: input });
          setInput("");
        }}
      >
        <input
          className="flex-1 rounded border px-3 py-2"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your documents…"
        />
        {busy ? (
          <button
            type="button"
            className="rounded border px-3 py-2"
            onClick={stop}
          >
            Stop
          </button>
        ) : (
          <button type="submit" className="rounded border px-3 py-2">
            Send
          </button>
        )}
      </form>
    </div>
  );
}
