import { Mastra } from "@mastra/core";
import { chatAgent } from "./agents/chat";

export const mastra = new Mastra({
  agents: { chatAgent },
});
