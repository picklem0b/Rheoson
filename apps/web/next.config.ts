import type { NextConfig } from "next";

/**
 * Next refuses cross-origin requests to dev resources unless the origin is
 * declared, and hydration never starts when that happens. Preview hostnames are
 * per-VM, so it comes from the environment instead of being committed.
 */
const devOrigin = process.env.NEXT_DEV_ORIGIN;

const nextConfig: NextConfig = {
  transpilePackages: ["@music/providers", "@music/shared"],
  typedRoutes: false,
  /* The floating dev badge parks itself over the header wordmark on a phone. */
  devIndicators: false,
  ...(devOrigin ? { allowedDevOrigins: [devOrigin] } : {}),
};

export default nextConfig;
