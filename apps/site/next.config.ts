import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPES === "1" },
  transpilePackages: [
    "@cpc/analyzer",
    "@cpc/design",
    "@cpc/league",
    "@cpc/managers",
    "@cpc/midseason",
    "@cpc/rankings",
    "@cpc/sim",
    "@cpc/waiver",
    "@cpc/week",
    "@cpc/wrapped",
  ],
};

export default nextConfig;
