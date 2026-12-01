"use client";

import { useCallback, useEffect, useState } from "react";

import { CONSENT_KEY, GA4_ID, isProductionHost, OPEN_CONSENT_EVENT, parseConsent, serializeConsent } from "@/lib/analytics";

type GaWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; __geotraceGa?: boolean };

function readConsent(): boolean | null {
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY), Date.now())?.statistics ?? null;
  } catch {
    return null;
  }
}

function saveConsent(statistics: boolean): void {
  try {
    localStorage.setItem(CONSENT_KEY, serializeConsent(statistics, Date.now()));
  } catch {
    /* brak dostępu do localStorage: zapytamy przy następnym wejściu */
  }
}

/** Wczytuje Google Analytics raz na kartę. Zmiany adresu w aplikacji GA liczy sam (pomiar zaawansowany, historia przeglądarki). */
function loadAnalytics(): void {
  const w = window as GaWindow;
  if (w.__geotraceGa || !isProductionHost(window.location.hostname)) return;
  w.__geotraceGa = true;
  w.dataLayer = w.dataLayer ?? [];
  w.gtag = function gtag() {
    // gtag wymaga obiektu arguments, nie tablicy.
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer?.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", GA4_ID);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
  document.head.appendChild(script);
}

/** Po wycofaniu zgody usuwamy pliki cookie Analytics (_ga, _ga_*) z tej domeny i z domeny nadrzędnej. */
function removeAnalyticsCookies(): void {
  const host = window.location.hostname;
  const domains = ["", host, `.${host.replace(/^www\./, "")}`];
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    if (!name || !/^_ga(_|$)/.test(name)) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

/** Link do ponownego otwarcia okna zgody (stopka). */
export function CookieSettingsLink() {
  return (
    <button type="button" className="link-btn" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}>
      Ustawienia cookies
    </button>
  );
}

/** Okno zgody na statystyki dla publicznych stron (layout (site)). */
export function CookieConsent() {
  const [choice, setChoice] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stored = readConsent();
    setChoice(stored);
    setOpen(stored === null);
    if (stored) loadAnalytics();
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, onOpen);
  }, []);

  const choose = useCallback(
    (statistics: boolean) => {
      saveConsent(statistics);
      setOpen(false);
      setChoice(statistics);
      if (statistics) {
        loadAnalytics();
      } else if (choice) {
        // Działającego skryptu nie da się wyłączyć bez przeładowania strony.
        removeAnalyticsCookies();
        window.location.reload();
      }
    },
    [choice],
  );

  if (!open) return null;

  return (
    <div className="consent" role="dialog" aria-live="polite" aria-labelledby="consent-title">
      <p id="consent-title" className="consent-title">
        Pliki cookie
      </p>
      <p className="consent-text">
        Używamy plików cookie niezbędnych do działania serwisu (logowanie, polecenia w programie partnerskim). Za Twoją
        zgodą włączymy też Google Analytics (Google Ireland Limited), żeby liczyć wejścia i sprawdzać, skąd przychodzą
        odwiedzający. Analytics zapisuje pliki cookie _ga do 14 miesięcy, a dane mogą trafiać do Google w USA. Zdanie
        możesz zmienić w każdej chwili w stopce, w Ustawieniach cookies.
      </p>
      <div className="consent-actions">
        <button type="button" className="btn sm" onClick={() => choose(true)}>
          Zgadzam się
        </button>
        <button type="button" className="btn ghost sm" onClick={() => choose(false)}>
          Tylko niezbędne
        </button>
      </div>
    </div>
  );
}
