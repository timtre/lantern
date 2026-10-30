import { connection } from "next/server";
import { prisma } from "@lantern/db";

export default async function Page() {
  // Render on each request, not at build time (the build has no database).
  await connection();
  const documentCount = await prisma.document.count();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 p-24">
      <h1 className="text-4xl font-bold">Lantern</h1>
      <p className="text-neutral-400">
        {documentCount} {documentCount === 1 ? "document" : "documents"} in the
        library
      </p>
    </main>
  );
}
