import type { NextConfig } from "next";

// Em GitHub Pages o site vive numa subpasta (/izy-izzy-demo).
// Em Cloudflare Pages ou num domínio próprio, deixe BASE_PATH vazio.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_ORIGEM: process.env.SITE_URL ?? "" },
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  devIndicators: false,
  experimental: { inlineCss: process.env.CSS_INLINE === "1", agentUpgrade: false },
  turbopack: {
    root: __dirname,
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
