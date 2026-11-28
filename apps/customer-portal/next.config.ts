import { resolve } from "node:path";
import type { NextConfig } from "next";

const target = process.env.API_PROXY_TARGET || (process.env.VERCEL ? undefined : "http://127.0.0.1:8001");
const backend = target ? new URL(target) : undefined;
if (
  backend && (
    !["https:", "http:"].includes(backend.protocol) ||
    (process.env.VERCEL && backend.protocol !== "https:") ||
    backend.username || backend.password || backend.pathname !== "/" || backend.search || backend.hash
  )
) {
  throw new Error("API_PROXY_TARGET must be a bare origin (HTTPS on Vercel).");
}

const config: NextConfig = {
  agentRules: false,
  devIndicators: false,
  poweredByHeader: false,
  logging: { incomingRequests: { ignore: [/^\/reset-password(?:\/|$)/] } },
  turbopack: { root: resolve(__dirname, "../..") },
  transpilePackages: ["@founders/api-client"],
  allowedDevOrigins: ["customer.localhost"],
  env: { NEXT_PUBLIC_STUDIO_API_PENDING: backend ? "0" : "1" },
  async rewrites() {
    return backend ? [{ source: "/api/v1/:path*/", destination: `${backend.origin}/api/v1/:path*/` }] : [];
  },
  async headers() {
    return [
      {
        source: "/api/v1/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "x-vercel-enable-rewrite-caching", value: "0" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  skipTrailingSlashRedirect: true,
};

export default config;
