import { Agent } from "@mastra/core/agent";

export const chatAgent = new Agent({
  id: "chat-agent",
  name: "Chat Agent",
  instructions:
    "あなたは親切で役立つAIアシスタントです。常に日本語で応答してください。",
  model: "anthropic/claude-sonnet-4-6",
});
