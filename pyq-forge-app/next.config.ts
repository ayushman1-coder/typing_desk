import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  cacheComponents: true,
  partialPrefetching: true,
  // seed/ lives outside public/ and must never be HTTP-reachable.
  async headers() {
    return [
      {
        source: "/seed/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/seed/:path*",
        destination: "/404",
        permanent: false,
      },
    ];
  },
  // Serve figures via API (disk first, then DB bytea) so missing public/assets
  // files from the slim publish pack still resolve after seed uploads blobs.
  async rewrites() {
    return [
      {
        source: "/assets/:path*",
        destination: "/api/media/:path*",
      },
    ];
  },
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
