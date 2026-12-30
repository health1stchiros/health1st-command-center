import type { NextConfig } from "next";

const frameAncestors = [
  "'self'",
  "https://*.gohighlevel.com",
  "https://*.leadconnectorhq.com",
  "https://app.health1stchiros.com",
  "https://*.health1stchiros.com",
].join(" ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  serverExternalPackages: ["@prisma/client", "prisma", "pg"],
  outputFileTracingIncludes: {
    "*": ["./prisma/**/*", "./node_modules/.prisma/client/**/*", "./public/media/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${frameAncestors}`,
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
