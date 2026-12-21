import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Never let Clerk invent temporary development keys: sign-in stays off until
  // the owner has created the Clerk app and set real keys (docs/SERVER_SETUP.md).
  env: { NEXT_PUBLIC_CLERK_KEYLESS_DISABLED: "1" },
  partialPrefetching: true,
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
