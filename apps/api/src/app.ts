import { Hono } from "hono";
import { cors } from "hono/cors";

import { healthRoute } from "./routes/health";
import { streamRoute } from "./routes/stream";

export const app = new Hono();

app.use(
  "*",
  cors({
    origin: (origin) => origin,
    allowMethods: ["GET", "OPTIONS"],
  }),
);

app.route("/health", healthRoute);
app.route("/stream", streamRoute);

app.notFound((c) => c.json({ error: "Not found" }, 404));

app.onError((error, c) => {
  console.error("[api] unhandled error", error);

  return c.json({ error: "Internal error" }, 500);
});

export type ApiApp = typeof app;
