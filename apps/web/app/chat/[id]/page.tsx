import { notFound, redirect } from "next/navigation";
import * as z from "zod";
import { getServerAuthSession } from "@/server/auth";
import { loadConversation } from "@/server/chat/store";
import { Chat } from "@/app/_components/chat";

export default async function ChatPage({ params }: PageProps<"/chat/[id]">) {
  const { id } = await params;
  const session = await getServerAuthSession();
  if (!session) {
    redirect("/api/auth/signin");
  }
  // A bad ID would make Postgres throw, because the column is a uuid.
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const messages = await loadConversation(id, session.user.id);
  if (!messages) {
    notFound();
  }

  // key: a new Chat for each ID, so the old chat's state never leaks in.
  return <Chat key={id} id={id} initialMessages={messages} />;
}
