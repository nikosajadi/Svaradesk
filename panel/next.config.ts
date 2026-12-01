import type { NextConfig } from "next";

// Built as static files into out/ and served by Express at /panel
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/panel",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
