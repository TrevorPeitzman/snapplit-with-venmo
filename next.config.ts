import type { NextConfig } from "next";

// GitHub Pages serves project sites from /<repo-name>/. The deploy workflow sets
// NEXT_PUBLIC_BASE_PATH from actions/configure-pages; leave it empty for local
// dev or a custom domain.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  // Build a fully static site into ./out (no Node server needed).
  output: "export",
  basePath,
  // Emit /split/index.html etc. so static hosts resolve /split/ without rewrites.
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
