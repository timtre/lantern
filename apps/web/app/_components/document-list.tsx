"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function DocumentList() {
  const trpc = useTRPC();
  // Suspends until the data is there. The <Suspense> in page.tsx shows "Loading…".
  const { data } = useSuspenseQuery({
    ...trpc.document.list.queryOptions(),
    // Ask again every 2 s while the worker is busy. Stop when all are done.
    refetchInterval: (query) =>
      query.state.data?.some(
        (doc) => doc.status === "pending" || doc.status === "processing",
      )
        ? 2000
        : false,
  });

  return (
    <ul className="list-disc">
      {data.map((doc) => (
        <li key={doc.id}>
          {doc.title}{" "}
          {doc.status !== "ready" && (
            <span
              className={
                doc.status === "failed"
                  ? "text-sm text-red-500"
                  : "text-sm text-neutral-400"
              }
              title={doc.error ?? undefined}
            >
              ({doc.status})
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
