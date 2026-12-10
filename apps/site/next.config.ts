/**
 * Next.js config for the static export that the Cloudflare Worker of each client serves.
 * Trailing slashes keep the URLs the same as the folder layout in `public/`.
 */
import type { NextConfig } from "next";

// The client build writes the route files of each package of the client, so the config gates no route.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // The browser check sets SKIP_BUILD_TYPES on a build whose types another build or job already checks.
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPES === "1" },
  // Each package ships TSX source with no build step, so the site build compiles it.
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
  ],
};

export default nextConfig;
