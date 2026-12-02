import type { NextConfig } from "next";

// Built as static files into out/ and served by Express at /demo/liyan
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/demo/liyan",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
