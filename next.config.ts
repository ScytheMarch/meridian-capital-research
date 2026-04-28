import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output ships a slim self-contained server bundle for Docker —
  // ~40MB image instead of dragging the entire node_modules in. Required by
  // the Dockerfile (which copies .next/standalone).
  output: "standalone",
};

export default nextConfig;
