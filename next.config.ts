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
  // DECISION (integrator, user request "a good website"): "/" is now a public landing page
  // (src/app/page.tsx) instead of CLAUDE.md §5's redirect to /provider. The demo itself starts at
  // /provider?demo=1 and /portal/<token> as before.
};

export default nextConfig;
