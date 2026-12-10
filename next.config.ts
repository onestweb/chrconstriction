import type { NextConfig } from "next";

// STATIC_EXPORT=1 npm run build  -> plain files in /out for Apache hosting
// (DirectAdmin subdomain public_html). Normal builds stay a Next.js server app.
const exportMode = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  cacheComponents: !exportMode,
  partialPrefetching: !exportMode,
  reactCompiler: true,
  images: { unoptimized: exportMode },
  ...(exportMode ? { output: "export" as const, trailingSlash: true } : {}),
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
