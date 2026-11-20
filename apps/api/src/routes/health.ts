import { activeProviderId, listProviders } from "@music/providers";
import { Hono } from "hono";

export const healthRoute = new Hono();

healthRoute.get("/", (c) =>
  c.json({
    status: "ok",
    activeProvider: activeProviderId,
    providers: listProviders().map((provider) => provider.id),
    timestamp: new Date().toISOString(),
  }),
);
