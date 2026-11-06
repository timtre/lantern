"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTRPC } from "@/trpc/client";

export function ConversationList() {
  const trpc = useTRPC();
  const { data } = useQuery(trpc.conversation.list.queryOptions());
  const { id } = useParams<{ id?: string }>();

  return (
    <nav className="flex flex-col gap-1">
      {/* No prefetch: /chat makes a new ID on each visit. */}
      <Link
        href="/chat"
        prefetch={false}
        className="mb-2 rounded border px-3 py-2 text-center"
      >
        New chat
      </Link>
      {data?.map((conversation) => (
        <Link
          key={conversation.id}
          href={`/chat/${conversation.id}`}
          className={`truncate rounded px-3 py-2 ${
            conversation.id === id ? "bg-neutral-200 dark:bg-neutral-800" : ""
          }`}
        >
          {conversation.title || "Untitled"}
        </Link>
      ))}
    </nav>
  );
}
