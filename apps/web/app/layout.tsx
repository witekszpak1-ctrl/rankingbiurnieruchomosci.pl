import type { Metadata } from "next";
// Czcionki z naszego serwera (bez łączenia przeglądarki z Google Fonts): Archivo w nagłówkach, Instrument Sans w tekście,
// IBM Plex Mono w drobnych etykietach.
import "@fontsource-variable/archivo";
import "@fontsource-variable/instrument-sans";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";
// Portale 2-8: własne kroje i arkusz. Warunek jest stały w czasie budowania (next.config.mjs, env), więc paczka portalu
// nieruchomości ich nie zawiera, a paczka innego portalu ma tylko swój. Portal 2-8 musi być więc zbudowany ze swoją
// wartością PORTAL (i tak musi: strony statyczne powstają przy budowaniu).
/* eslint-disable @typescript-eslint/no-require-imports */
if (process.env.PORTAL_THEME_FONTS !== "" && process.env.PORTAL_THEME_FONTS !== "nieruchomosci") require("./portale/wspolne.css");
if (process.env.PORTAL_THEME_FONTS === "rachunkowe") {
  require("@fontsource-variable/sora");
  require("@fontsource-variable/dm-sans");
  require("./portale/rachunkowe.css");
}
if (process.env.PORTAL_THEME_FONTS === "oze") {
  require("@fontsource-variable/newsreader");
  require("@fontsource-variable/onest");
  require("./portale/oze.css");
}
if (process.env.PORTAL_THEME_FONTS === "remonty") {
  require("@fontsource-variable/bricolage-grotesque");
  require("@fontsource-variable/manrope");
  require("./portale/remonty.css");
}
if (process.env.PORTAL_THEME_FONTS === "budowlane") {
  require("@fontsource-variable/inter-tight");
  require("./portale/budowlane.css");
}
if (process.env.PORTAL_THEME_FONTS === "warsztaty") {
  require("@fontsource-variable/red-hat-display");
  require("./portale/warsztaty.css");
}
if (process.env.PORTAL_THEME_FONTS === "przeprowadzki") {
  require("@fontsource-variable/outfit");
  require("@fontsource-variable/plus-jakarta-sans");
  require("./portale/przeprowadzki.css");
}
if (process.env.PORTAL_THEME_FONTS === "weterynarze") {
  require("@fontsource-variable/gabarito");
  require("@fontsource-variable/figtree");
  require("./portale/weterynarze.css");
}
if (process.env.PORTAL_THEME_FONTS === "estetyka") {
  require("@fontsource-variable/bodoni-moda");
  require("@fontsource-variable/hanken-grotesk");
  require("./portale/estetyka.css");
}
/* eslint-enable @typescript-eslint/no-require-imports */
import { CookieConsent } from "@/components/CookieConsent";
import { SITE_NAME, SITE_URL } from "@/lib/format";
import { currentPortal } from "@/lib/portal";

const portal = currentPortal();

// Wdrożenia podglądowe Vercel (preview) nie mogą konkurować z produkcją w wynikach wyszukiwania.
const isPreview = process.env.VERCEL_ENV !== undefined && process.env.VERCEL_ENV !== "production";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} w Polsce`, template: `%s | ${SITE_NAME}` },
  description: portal.texts.layoutDescription,
  applicationName: SITE_NAME,
  // Ikony portalu: adresy /icon.svg, /favicon.ico, /apple-icon.png (app/marka/[file]) wybierają pliki z brand/<portal>/.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16", type: "image/x-icon" },
      { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
  },
  openGraph: { siteName: SITE_NAME, locale: "pl_PL", type: "website" },
  twitter: { card: "summary_large_image" },
  // Weryfikacja własności w Google Search Console
  verification: { google: "xZ1iC4kL0YXvL3t_6GTo_0zPiGXxzrrVJnaYu2YWbPw" },
  ...(isPreview ? { robots: { index: false, follow: false } } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" data-theme={portal.themeId}>
      <head>
        {/* Zmniejszone obrazki firm (lib/images.ts) */}
        <link rel="preconnect" href="https://wsrv.nl" />
      </head>
      <body>
        {children}
        <CookieConsent pulseSite={portal.pulseSite} />
      </body>
    </html>
  );
}
