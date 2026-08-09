import { Hono } from "hono";
import { prisma } from "@/lib/prisma";
import { chatAgent } from "@/mastra/agents/chat";

const chat = new Hono();

chat.post("/session", async (c) => {
  const session = await prisma.session.create({ data: {} });
  return c.json({ sessionId: session.id });
});

chat.post("/message", async (c) => {
  const { sessionId, content } = await c.req.json<{
    sessionId: string;
    content: string;
  }>();

  const stored = await prisma.message.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
  });

  const history = [
    ...stored.map((m) =>
      m.role === "user"
        ? { role: "user" as const, content: m.content }
        : { role: "assistant" as const, content: m.content }
    ),
    { role: "user" as const, content },
  ];

  const response = await chatAgent.generate(history);
  const assistantContent = response.text;

  await prisma.message.createMany({
    data: [
      { sessionId, role: "user", content },
      { sessionId, role: "assistant", content: assistantContent },
    ],
  });

  await prisma.session.update({ where: { id: sessionId }, data: {} });

  return c.json({ content: assistantContent });
});

chat.get("/session/:id/messages", async (c) => {
  const sessionId = c.req.param("id");
  const messages = await prisma.message.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
  });
  return c.json({ messages });
});

export default chat;
