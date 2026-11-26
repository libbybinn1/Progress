import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // DECISION: Cache Components / Partial Prefetching are disabled. All app data is
  // client-side (Zustand + localStorage), so server caching buys nothing, and its
  // <Activity> navigation keeps hidden routes mounted (bad for the mic recorder).
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // CLAUDE.md §5: "/" → /provider
  async redirects() {
    return [{ source: "/", destination: "/provider", permanent: false }];
  },
};

export default nextConfig;
