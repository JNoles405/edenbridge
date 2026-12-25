import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Never let Clerk invent temporary development keys: sign-in stays off until
  // the owner has created the Clerk app and set real keys (docs/SERVER_SETUP.md).
  env: { NEXT_PUBLIC_CLERK_KEYLESS_DISABLED: "1" },
  partialPrefetching: true,
  // A pack's name changes when anything in it does, so a browser may keep it for good.
  headers: async () => [{ source: "/packs/:file(.*\\.bin)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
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
