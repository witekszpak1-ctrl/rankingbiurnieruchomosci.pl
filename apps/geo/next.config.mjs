/** Content Studio wszystkich portali: osobny kontener na tym samym serwerze (kod w prywatnym repo). Logowanie sprawdza przez /api/studio/kto. */
const STUDIO = process.env.STUDIO_URL || "http://studio-rankingi:3200";
const STUDIO_PATHS = [
  "/admin/content-studio",
  "/admin/content-studio/:path*",
  "/studio-zasoby/:path*",
  "/api/admin/content-studio/:path*",
  "/api/admin/blog",
  "/api/admin/blog/:path*",
  "/api/admin/sites",
  "/api/studio-blog/:path*",
  "/api/studio-obrazy/:path*",
  "/api/transcribe",
  "/api/transcribe/:path*",
  "/api/notifications",
  "/api/notifications/:path*",
  "/api/webhooks/blog-studio/:path*",
  "/api/webhooks/ads-studio/:path*",
  "/api/webhooks/content-studio",
  "/api/webhooks/content-studio/:path*",
  "/api/webhooks/postforme",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Research i pisanie wpisu przez AI trwa kilka minut; domyślnie przekazywanie kończy się po 30 sekundach.
  experimental: { proxyTimeout: 300_000 },
  async rewrites() {
    return STUDIO_PATHS.map((source) => ({ source, destination: `${STUDIO}${source}` }));
  },
  async headers() {
    return [
      // Panel klienta i partnera: dane prywatne, nigdy w publicznej pamięci podręcznej ani w wyszukiwarce.
      { source: "/(panel|partner/panel|admin)/:path*", headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ] },
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
      ] },
    ];
  },
};
export default nextConfig;
