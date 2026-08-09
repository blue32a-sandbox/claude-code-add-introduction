import { Hono } from "hono";
import { handle } from "hono/vercel";
import chat from "@/api/chat";

const app = new Hono().basePath("/api");

app.route("/chat", chat);

export const GET = handle(app);
export const POST = handle(app);
