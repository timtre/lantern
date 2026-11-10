import { noop } from "@tanstack/react-query";
import Link from "next/link";
import { getServerAuthSession } from "@/server/auth";
import { getQueryClient, HydrateClient, trpc } from "@/trpc/server";
import { DocumentList } from "./_components/document-list";
import { UploadForm } from "./_components/upload-form";
import { Suspense } from "react";

export default async function Page() {
  const session = await getServerAuthSession();

  // Start the query on the server. DocumentList gets the result with no extra fetch.
  if (session) {
    void getQueryClient().query(trpc.document.list.queryOptions()).catch(noop);
  }

  return (
    <HydrateClient>
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-24">
        <h1 className="text-4xl font-bold">Lantern</h1>
        {session ? (
          <>
            <p className="text-neutral-400">
              Logged in as {session.user.name}.{" "}
              <Link href="/api/auth/signout" className="underline">
                Sign out
              </Link>
            </p>

            <UploadForm />
            <Suspense fallback={<p className="text-neutral-400">Loading…</p>}>
              <DocumentList />
            </Suspense>
            <Link href="/chat" prefetch={false} className="underline">
              Open chat
            </Link>
          </>
        ) : (
          <Link href="/api/auth/signin" className="underline">
            Sign in with GitHub
          </Link>
        )}
      </main>
    </HydrateClient>
  );
}
