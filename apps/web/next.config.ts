import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@music/providers", "@music/shared"],
  typedRoutes: false,
};

export default nextConfig;
