"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useTRPC } from "@/trpc/client";

const MAX_BYTES = 1_000_000;

// FileList exists only in the browser. This file also runs on the server
// for the first render, so we check the shape, not `instanceof FileList`.
const schema = z.object({
  files: z
    .custom<FileList>()
    .refine((files) => files?.length === 1, "Choose one file")
    .refine(
      (files) => /\.(md|markdown)$/i.test(files?.[0]?.name ?? ""),
      "Only Markdown files (.md)",
    )
    .refine(
      (files) => (files?.[0]?.size ?? 0) <= MAX_BYTES,
      "The file is bigger than 1 MB",
    ),
});

export function UploadForm() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const upload = useMutation(
    trpc.document.upload.mutationOptions({
      // The new document must show up in the list.
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: trpc.document.list.queryKey(),
        }),
    }),
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const busy = isSubmitting || upload.isPending;

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={handleSubmit(async ({ files }) => {
        const file = files[0]!;
        const content = await file.text();
        upload.mutate(
          { filename: file.name, content },
          { onSuccess: () => reset() },
        );
      })}
    >
      <div className="flex gap-2">
        <input
          type="file"
          accept=".md,.markdown,text/markdown"
          className="rounded border px-3 py-2"
          {...register("files")}
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded border px-3 py-2 disabled:opacity-50"
        >
          {busy ? "Uploading…" : "Upload"}
        </button>
      </div>
      {errors.files && (
        <p className="text-sm text-red-500">{errors.files.message}</p>
      )}
      {upload.error && (
        <p className="text-sm text-red-500">{upload.error.message}</p>
      )}
    </form>
  );
}
