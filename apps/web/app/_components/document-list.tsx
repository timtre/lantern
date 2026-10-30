"use client";

import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function DocumentList() {
  const trpc = useTRPC();
  const { data, isPending, error } = useQuery(
    trpc.document.list.queryOptions(),
  );

  if (isPending) return <p className="text-neutral-400">Loading...</p>;
  if (error) return <p className="text-red-500">{error.message}</p>;

  return (
    <ul className="list-disc">
      {data.map((doc) => (
        <li key={doc.id}>{doc.title}</li>
      ))}
    </ul>
  );
}
