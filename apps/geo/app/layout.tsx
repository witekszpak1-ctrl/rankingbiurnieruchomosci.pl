import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "AI Stats: czy AI poleca Twoją firmę?", template: "%s | AI Stats" },
  description: "Sprawdź, czy ChatGPT, Gemini, Claude i Google AI polecają Twoją firmę, kogo polecają zamiast niej i z jakich stron korzystają.",
  // Do czasu wyboru domeny i startu sprzedaży strona nie trafia do wyszukiwarek.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f6fb",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Inter+Tight:wght@600;700;800;900&family=Caveat:wght@600;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
