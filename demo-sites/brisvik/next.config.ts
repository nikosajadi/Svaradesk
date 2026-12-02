import type { NextConfig } from "next";

// Built as static files into out/ and served by Express at /demo/brisvik
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/demo/brisvik",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
