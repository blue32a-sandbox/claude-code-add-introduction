import type { IncomingMessage, ServerResponse } from "node:http";

export const handleRequest = (_req: IncomingMessage, res: ServerResponse): void => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Hello World");
};
