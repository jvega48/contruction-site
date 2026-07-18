import { Metadata } from "next";
import { getPortalSession } from "@/lib/portal-auth";
import { prisma } from "@/lib/prisma";
import { MessageForm } from "./message-form";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function PortalMessagesPage() {
  const { client, dbUser } = await getPortalSession();

  const messages = await prisma.message.findMany({
    where: { clientId: client.id },
    orderBy: { createdAt: "asc" },
    include: { sender: true },
  });

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Messages</h1>
        <p className="text-muted-foreground">Chat directly with your project manager.</p>
      </div>

      <div className="flex-1 space-y-3 rounded-lg border bg-card p-4">
        {messages.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">No messages yet. Say hello!</p>
        )}
        {messages.map((message) => {
          const isMe = message.senderId === dbUser.id;
          return (
            <div
              key={message.id}
              className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[80%] rounded-lg px-4 py-2 text-sm",
                  isMe ? "bg-primary text-primary-foreground" : "bg-muted"
                )}
              >
                {message.body}
              </div>
              <span className="mt-1 text-xs text-muted-foreground">
                {isMe ? "You" : message.sender.fullName} ·{" "}
                {message.createdAt.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}
              </span>
            </div>
          );
        })}
      </div>

      <MessageForm />
    </div>
  );
}
