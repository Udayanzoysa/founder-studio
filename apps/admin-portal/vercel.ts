const target = process.env.API_PROXY_TARGET;
const backend = target ? new URL(target) : undefined;
if (
  backend && (
    backend.protocol !== "https:" || backend.username || backend.password ||
    backend.pathname !== "/" || backend.search || backend.hash
  )
) {
  throw new Error("API_PROXY_TARGET must be a bare HTTPS origin, for example https://api.example.com.");
}

export const config = {
  framework: "vite",
  outputDirectory: "dist",
  redirects: [{ source: "/", destination: "/admin/", permanent: false }],
  rewrites: [
    ...(backend ? [{ source: "/api/v1/:path*/", destination: `${backend.origin}/api/v1/:path*/` }] : []),
    { source: "/admin/assets/:asset*", destination: "/assets/:asset*" },
    { source: "/admin", destination: "/index.html" },
    { source: "/admin/:path((?!assets(?:/|$)).*)", destination: "/index.html" },
  ],
  headers: [
    {
      source: "/api/v1/:path*",
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "x-vercel-enable-rewrite-caching", value: "0" },
      ],
    },
    {
      source: "/admin/:path*",
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
};
