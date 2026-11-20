import { getProviderOrNull, ProviderError } from "@music/providers";
import { Hono } from "hono";

export const streamRoute = new Hono();

streamRoute.get("/:provider/:trackId", async (c) => {
  const provider = getProviderOrNull(c.req.param("provider"));

  if (!provider) {
    return c.json({ error: "Unknown provider" }, 404);
  }

  try {
    const track = await provider.getTrack(c.req.param("trackId"));

    if (!track?.streamUrl) {
      return c.json({ error: "Track not found" }, 404);
    }

    return c.redirect(track.streamUrl, 307);
  } catch (error) {
    if (error instanceof ProviderError) {
      return c.json({ error: error.message }, error.status as 404 | 502);
    }

    throw error;
  }
});
