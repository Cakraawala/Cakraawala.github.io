import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Build timestamp: lets "Baru" badges be decided at build time (no layout shift after load)
  env: { NEXT_PUBLIC_BUILD_TIME: String(Date.now()) },
};

export default nextConfig;
