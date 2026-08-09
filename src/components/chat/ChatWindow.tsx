"use client";

import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type Props = {
  messages: Message[];
};

export default function ChatWindow({ messages }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 min-h-0">
      {messages.length === 0 && (
        <p className="text-center text-sm text-gray-400 mt-8">
          メッセージを入力して会話を始めてください
        </p>
      )}
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          role={message.role}
          content={message.content}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
