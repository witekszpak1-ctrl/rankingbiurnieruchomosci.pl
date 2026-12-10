/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Odbiór poczty (IMAP): pakiety Node ładowane wprost z node_modules, bez pakowania przez bundler.
  serverExternalPackages: ["imapflow", "mailparser"],
  // Dema dla firm: dawniej /makiety, teraz /demo (Witek 9.12.2026).
  async redirects() {
    return [{ source: "/makiety/:path*", destination: "/demo/:path*", permanent: true }];
  },
  // Dema w stylu 3D pod krótkim adresem: /demo/pizzeria pokazuje public/demo/pizzeria.html (Witek 10.12.2026).
  async rewrites() {
    return [{ source: "/demo/pizzeria", destination: "/demo/pizzeria.html" }];
  },
  async headers() {
    return [
      // Podgląd strony klienta i jego panel: poza wyszukiwarką, panel nigdy w publicznej pamięci podręcznej.
      { source: "/s/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/s/:slug/panel/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
      ] },
    ];
  },
};
export default nextConfig;
