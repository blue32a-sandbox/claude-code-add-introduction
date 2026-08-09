"use client";

import { useState, useEffect } from "react";
import ChatWindow from "@/components/chat/ChatWindow";
import MessageInput from "@/components/chat/MessageInput";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    fetch("/api/chat/session", { method: "POST" })
      .then((res) => res.json())
      .then((data: { sessionId: string }) => setSessionId(data.sessionId));
  }, []);

  const handleSend = async (content: string) => {
    if (!sessionId) return;

    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", content },
    ]);
    setIsSending(true);

    try {
      const res = await fetch("/api/chat/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, content }),
      });
      const data: { content: string } = await res.json();
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: data.content },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col min-h-0">
      <header className="shrink-0 border-b border-gray-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <h1 className="text-lg font-semibold text-gray-900">AIチャット</h1>
        </div>
      </header>

      <div className="flex flex-1 flex-col min-h-0 max-w-3xl w-full mx-auto">
        <ChatWindow messages={messages} />
        <MessageInput
          onSend={handleSend}
          disabled={isSending || sessionId === null}
        />
      </div>
    </div>
  );
}
