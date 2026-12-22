import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // The floating badge sits on top of the sidebar footer in screenshots.
  devIndicators: false,
  // PGlite only runs in the browser; keep its WASM out of the server bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
