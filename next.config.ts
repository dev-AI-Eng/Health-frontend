import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `cacheComponents` and the `partialPrefetching` that depends on it are both
  // off deliberately. They treat a page as cacheable until told otherwise, and
  // forbid the per-route `dynamic` escape hatch. Every page here reads a live
  // clinic, so a cached render would show one person the patients another
  // person saw. Freshness is the requirement; caching would have to earn its
  // place, one route at a time, against that.

  // A server with only the files it needs, for the container image.
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // A clinic's spreadsheet, up to what the importer accepts. The defaults are 1 MB for an
    // action and 10 MB for what passes through `proxy.ts`. In production the reverse proxy
    // allows this size on the import page only.
    serverActions: { bodySizeLimit: "51mb" },
    proxyClientMaxBodySize: "51mb",
  },
  headers: async () => [
    {
      // The content security policy is in `proxy.ts`, because it changes with every page.
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
