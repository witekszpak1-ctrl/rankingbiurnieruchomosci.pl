import "@fontsource-variable/inter";
import "@fontsource-variable/instrument-sans";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "./paleta.css";
import { fontVars } from "@/lib/fonts";
import { BRAND } from "@/lib/landing";
import { DEFAULT_LANG, LANG_HEADER, isLang } from "@/lib/trasy";

export const metadata: Metadata = {
  title: `${BRAND.name} - nowa strona w 3 godziny`,
  description: "Darmowa analiza strony i nowa strona z panelem dla Twojej firmy.",
  robots: { index: false, follow: false },
  // Strony klientów (/s/...) mają własną ikonę, patrz app/s/[slug]/layout.tsx.
  icons: { icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }], apple: "/brand/apple-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** Podgląd innej palety: ?paleta=granat albo ?paleta=lazur (zapamiętane w przeglądarce), ?paleta=kobalt wraca do domyślnej. */
const PALETA = `try{var q=new URLSearchParams(location.search).get("paleta"),k="strony-paleta";if(q){q==="kobalt"?localStorage.removeItem(k):localStorage.setItem(k,q)}var p=localStorage.getItem(k);if(p==="granat"||p==="lazur")document.documentElement.dataset.paleta=p}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Język strony sprzedażowej ustawia middleware (adres z przedrostkiem /pl, /en, /de). Reszta serwisu jest po polsku.
  const fromHeader = (await headers()).get(LANG_HEADER);
  const lang = isLang(fromHeader) ? fromHeader : DEFAULT_LANG;
  return (
    <html lang={lang} className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PALETA }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
