import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pyrite's Svelte assets resolve from /pyrite/. Keep this explicit namespace intact.
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  devIndicators: false,
  async headers() {
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    return [
      { source: "/:path*", headers: security },
      { source: "/wallpapers/:path*", headers: immutable },
      { source: "/backgrounds/:path*", headers: immutable },
      { source: "/books/thumbs/:path*", headers: immutable },
      { source: "/img/:path*", headers: immutable },
      { source: "/audio/:path*", headers: immutable },
      { source: "/fonts/:path*", headers: immutable },
      { source: "/assets/:path*", headers: immutable },
      { source: "/lumen/:path*", headers: immutable },
      { source: "/downloads/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }, { key: "X-Content-Type-Options", value: "nosniff" }] },
    ];
  },
};

export default nextConfig;
