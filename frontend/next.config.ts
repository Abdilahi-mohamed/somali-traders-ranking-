import path from "node:path";
import type { NextConfig } from "next";

const apiOrigin = process.env.API_ORIGIN?.trim().replace(/\/+$/, "") || "http://localhost:4000";
if (process.env.VERCEL && !apiOrigin.startsWith("https://")) {
  throw new Error("Set API_ORIGIN to the HTTPS URL of the Render API.");
}

const nextConfig: NextConfig = {
  agentRules: false,
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
