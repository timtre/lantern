import { ConversationList } from "./_components/conversation-list";

export default function ChatLayout({ children }: LayoutProps<"/chat">) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-r p-4">
        <ConversationList />
      </aside>
      <main className="flex flex-1 justify-center p-8">{children}</main>
    </div>
  );
}
